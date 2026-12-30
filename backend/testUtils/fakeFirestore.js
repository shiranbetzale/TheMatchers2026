function createFakeFirestore() {
  const collections = new Map();
  let idCounter = 1;

  function getMap(name) {
    if (!collections.has(name)) {
      collections.set(name, new Map());
    }
    return collections.get(name);
  }

  function snapshot(id, data) {
    return {
      id,
      exists: data !== undefined,
      data: () => (data === undefined ? undefined : {...data}),
    };
  }

  function matchesFilter(data, {field, op, value}) {
    const actual = data[field];

    if (op === 'in') {
      return Array.isArray(value) && value.map(String).includes(String(actual));
    }

    if (op === 'array-contains') {
      return Array.isArray(actual) && actual.includes(value);
    }

    return String(actual) === String(value);
  }

  function runQuery(name, filters, sortSpec, limitCount) {
    const map = getMap(name);
    let entries = Array.from(map.entries());

    filters.forEach(filter => {
      entries = entries.filter(([, data]) => matchesFilter(data, filter));
    });

    if (sortSpec) {
      const direction = sortSpec.direction === 'desc' ? -1 : 1;
      entries = [...entries].sort((a, b) => {
        const aValue = a[1][sortSpec.field];
        const bValue = b[1][sortSpec.field];
        const aTime = aValue instanceof Date ? aValue.getTime() : aValue;
        const bTime = bValue instanceof Date ? bValue.getTime() : bValue;

        if (aTime === bTime) return 0;
        return aTime > bTime ? direction : -direction;
      });
    }

    if (limitCount) {
      entries = entries.slice(0, limitCount);
    }

    return entries;
  }

  function createQuery(name, filters = [], sortSpec = null, limitCount = null) {
    return {
      where(field, op, value) {
        return createQuery(name, [...filters, {field, op, value}], sortSpec, limitCount);
      },
      orderBy(field, direction = 'asc') {
        return createQuery(name, filters, {field, direction}, limitCount);
      },
      limit(count) {
        return createQuery(name, filters, sortSpec, count);
      },
      async get() {
        const entries = runQuery(name, filters, sortSpec, limitCount);
        return {
          docs: entries.map(([id, data]) => snapshot(id, data)),
          empty: entries.length === 0,
          size: entries.length,
        };
      },
    };
  }

  function collection(name) {
    return {
      doc(id) {
        const docId = id || `fake-${idCounter++}`;
        return {
          id: docId,
          _exists: () => getMap(name).has(docId),
          async get() {
            return snapshot(docId, getMap(name).get(docId));
          },
          async set(data, options = {}) {
            const existing = options.merge ? getMap(name).get(docId) || {} : {};
            getMap(name).set(docId, {...existing, ...data});
          },
          async update(data) {
            const existing = getMap(name).get(docId) || {};
            getMap(name).set(docId, {...existing, ...data});
          },
          async delete() {
            getMap(name).delete(docId);
          },
        };
      },
      async get() {
        return createQuery(name).get();
      },
      where(field, op, value) {
        return createQuery(name).where(field, op, value);
      },
      orderBy(field, direction) {
        return createQuery(name).orderBy(field, direction);
      },
      async add(data) {
        const docId = `fake-${idCounter++}`;
        getMap(name).set(docId, {...data});
        return {id: docId};
      },
    };
  }

  return {
    collection,
    // Like a Firestore batch: every update must target an existing document.
    // All operations are checked before any of them is applied.
    batch() {
      const operations = [];
      return {
        set(ref, data, options) {
          operations.push({kind: 'set', ref, data, options});
          return this;
        },
        update(ref, data) {
          operations.push({kind: 'update', ref, data});
          return this;
        },
        delete(ref) {
          operations.push({kind: 'delete', ref});
          return this;
        },
        async commit() {
          const missing = operations.find(
            op => op.kind === 'update' && !op.ref._exists(),
          );

          if (missing) {
            const error = new Error(`NOT_FOUND: ${missing.ref.id}`);
            error.code = 5;
            throw error;
          }

          for (const op of operations) {
            if (op.kind === 'update') {
              await op.ref.update(op.data);
            } else if (op.kind === 'set') {
              await op.ref.set(op.data, op.options);
            } else {
              await op.ref.delete();
            }
          }
        },
      };
    },
    reset() {
      collections.clear();
      idCounter = 1;
    },
  };
}

module.exports = {createFakeFirestore};
