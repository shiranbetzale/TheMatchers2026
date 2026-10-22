const MODEL_REGISTRY = require('./modelRegistry');

async function populateResult(result, populateSpecs = []) {
  if (!populateSpecs.length || !result) {
    return result;
  }

  const documents = Array.isArray(result) ? result : [result];

  for (const spec of populateSpecs) {
    const path = typeof spec === 'string' ? spec : spec.path;
    const nested = typeof spec === 'object' ? spec.populate : null;
    const targetModel =
      MODEL_REGISTRY[path] ||
      (path === 'candidate' || path === 'matchWith'
        ? MODEL_REGISTRY.Profile
        : null) ||
      (path === 'assignedMatchmaker' || path === 'owner' || path === 'user'
        ? MODEL_REGISTRY.User
        : null);

    if (!targetModel || !path) {
      continue;
    }

    await Promise.all(
      documents.map(async document => {
        if (!document?.[path]) {
          return;
        }

        const populated =
          typeof document[path] === 'object'
            ? document[path]
            : await targetModel.findById(document[path]);
        document[path] = populated;

        if (populated && nested?.path) {
          const nestedModel =
            MODEL_REGISTRY[nested.path] ||
            (nested.path === 'assignedMatchmaker' ||
            nested.path === 'owner' ||
            nested.path === 'user'
              ? MODEL_REGISTRY.User
              : null);
          if (nestedModel && populated[nested.path]) {
            populated[nested.path] = await nestedModel.findById(
              populated[nested.path],
            );
          }
        }
      }),
    );
  }

  return Array.isArray(result) ? documents : documents[0];
}

module.exports = {populateResult};
