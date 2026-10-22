const {resetFakeFirestore} = require('../testUtils/mockFirebaseConfig');
const {createFirestoreModel} = require('./firestoreModel');

beforeEach(() => {
  resetFakeFirestore();
});

describe('firestoreModel', () => {
  test('create() persists a document and assigns an id', async () => {
    const Widget = createFirestoreModel('widgets', {modelName: 'Widget'});

    const widget = await Widget.create({name: 'Gadget'});

    expect(widget.id).toBeTruthy();
    expect(widget.name).toBe('Gadget');

    const found = await Widget.findById(widget.id);
    expect(found).toMatchObject({name: 'Gadget'});
  });

  test('find() filters by exact match and supports $in', async () => {
    const Widget = createFirestoreModel('widgets-find', {modelName: 'WidgetFind'});

    await Widget.create({name: 'A', status: 'active'});
    await Widget.create({name: 'B', status: 'archived'});
    await Widget.create({name: 'C', status: 'active'});

    const activeOnes = await Widget.find({status: 'active'});
    expect(activeOnes.map(item => item.name).sort()).toEqual(['A', 'C']);

    const inQuery = await Widget.find({status: {$in: ['archived']}});
    expect(inQuery).toHaveLength(1);
    expect(inQuery[0].name).toBe('B');
  });

  test('find() supports $or', async () => {
    const Widget = createFirestoreModel('widgets-or', {modelName: 'WidgetOr'});

    await Widget.create({name: 'A', owner: '1'});
    await Widget.create({name: 'B', owner: '2'});
    await Widget.create({name: 'C', owner: '3'});

    const results = await Widget.find({
      $or: [{owner: '1'}, {owner: '3'}],
    });

    expect(results.map(item => item.name).sort()).toEqual(['A', 'C']);
  });

  test('enforces uniqueFields with a Mongo-style duplicate error', async () => {
    const Widget = createFirestoreModel('widgets-unique', {
      modelName: 'WidgetUnique',
      uniqueFields: ['code'],
    });

    await Widget.create({code: 'ABC'});

    await expect(Widget.create({code: 'ABC'})).rejects.toMatchObject({
      code: 11000,
      keyPattern: {code: 1},
    });
  });

  test('updating a document keeps its own value from tripping the unique check', async () => {
    const Widget = createFirestoreModel('widgets-unique-update', {
      modelName: 'WidgetUniqueUpdate',
      uniqueFields: ['code'],
    });

    const widget = await Widget.create({code: 'ABC'});
    widget.name = 'Renamed';

    await expect(widget.save()).resolves.toMatchObject({
      code: 'ABC',
      name: 'Renamed',
    });
  });

  test('sort() orders by field and direction', async () => {
    const Widget = createFirestoreModel('widgets-sort', {modelName: 'WidgetSort'});

    await Widget.create({name: 'A', createdAt: new Date('2024-01-01')});
    await Widget.create({name: 'B', createdAt: new Date('2024-03-01')});
    await Widget.create({name: 'C', createdAt: new Date('2024-02-01')});

    const ascending = await Widget.find({}).sort({createdAt: 1});
    expect(ascending.map(item => item.name)).toEqual(['A', 'C', 'B']);

    const descending = await Widget.find({}).sort({createdAt: -1});
    expect(descending.map(item => item.name)).toEqual(['B', 'C', 'A']);
  });

  test('select() can omit passwordHash', async () => {
    const Widget = createFirestoreModel('widgets-select', {modelName: 'WidgetSelect'});
    await Widget.create({name: 'A', passwordHash: 'secret'});

    const [result] = await Widget.find({}).select('-passwordHash');
    expect(result.passwordHash).toBeUndefined();
  });

  test('findByIdAndDelete() removes the document', async () => {
    const Widget = createFirestoreModel('widgets-delete', {modelName: 'WidgetDelete'});
    const widget = await Widget.create({name: 'A'});

    const deleted = await Widget.findByIdAndDelete(widget.id);
    expect(deleted).toMatchObject({name: 'A'});

    const found = await Widget.findById(widget.id);
    expect(found).toBeNull();
  });

  test('findOneAndUpdate() with upsert creates when missing', async () => {
    const Widget = createFirestoreModel('widgets-upsert', {modelName: 'WidgetUpsert'});

    const upserted = await Widget.findOneAndUpdate(
      {name: 'New'},
      {status: 'active'},
      {upsert: true},
    );

    expect(upserted).toMatchObject({name: 'New', status: 'active'});
  });

  test('countDocuments() and deleteMany() operate on matching sets', async () => {
    const Widget = createFirestoreModel('widgets-bulk', {modelName: 'WidgetBulk'});
    await Widget.create({status: 'active'});
    await Widget.create({status: 'active'});
    await Widget.create({status: 'archived'});

    await expect(Widget.countDocuments({status: 'active'})).resolves.toBe(2);

    const {deletedCount} = await Widget.deleteMany({status: 'active'});
    expect(deletedCount).toBe(2);
    await expect(Widget.countDocuments({})).resolves.toBe(1);
  });

  test('populate() resolves a referenced document by id', async () => {
    const Owner = createFirestoreModel('owners', {modelName: 'User'});
    const Item = createFirestoreModel('items', {modelName: 'Item'});

    const owner = await Owner.create({fullName: 'Owner One'});
    const item = await Item.create({name: 'Thing', owner: owner.id});

    const [populated] = await Item.find({}).populate('owner');
    expect(populated.owner).toMatchObject({fullName: 'Owner One'});
  });
});
