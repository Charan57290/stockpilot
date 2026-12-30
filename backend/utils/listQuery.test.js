const assert = require('node:assert/strict');
const test = require('node:test');
const {
  assertQueryFields,
  escapeRegex,
  paginatedResponse,
  parseListQuery,
} = require('./listQuery');

test('list query parsing validates pagination and whitelisted sort fields', () => {
  assert.deepEqual(
    parseListQuery(
      { page: '2', limit: '10', sortBy: 'name', sortOrder: 'desc', search: 'tool' },
      { sortFields: ['name'], defaultSort: 'name' },
    ),
    {
      page: 2,
      limit: 10,
      skip: 10,
      sort: { name: -1 },
      search: 'tool',
    },
  );
  assert.throws(
    () => parseListQuery({ sortBy: 'password' }, { sortFields: ['name'], defaultSort: 'name' }),
    /Unsupported sort field/,
  );
  assert.throws(
    () => parseListQuery({ limit: '1000' }, { sortFields: ['name'], defaultSort: 'name' }),
    /limit must be between/,
  );
  assert.throws(
    () => parseListQuery(
      { search: ['first', 'second'] },
      { sortFields: ['name'], defaultSort: 'name' },
    ),
    /search must be a string/,
  );
});

test('search terms are escaped and unknown query keys are rejected', () => {
  assert.equal(escapeRegex('a+b'), 'a\\+b');
  assert.throws(() => assertQueryFields({ unexpected: 'value' }), /Unknown query parameter/);
});

test('paginated response reports page counts', () => {
  assert.deepEqual(paginatedResponse(['row'], 21, { page: 2, limit: 10 }), {
    data: ['row'],
    pagination: { page: 2, limit: 10, total: 21, pages: 3 },
  });
});
