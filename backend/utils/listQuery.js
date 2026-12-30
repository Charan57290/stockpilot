const { httpError } = require('./httpError');

const COMMON_QUERY_FIELDS = ['page', 'limit', 'search', 'sortBy', 'sortOrder'];

function assertQueryFields(query, allowedFields = []) {
  const allowed = new Set([...COMMON_QUERY_FIELDS, ...allowedFields]);
  const unknown = Object.keys(query).find((field) => !allowed.has(field));
  if (unknown) {
    throw httpError(400, `Unknown query parameter: ${unknown}`);
  }
}

function parseInteger(value, field, fallback, maximum) {
  if (value === undefined) return fallback;
  if (typeof value !== 'string' || !/^\d+$/.test(value)) {
    throw httpError(400, `${field} must be a positive integer`);
  }
  const parsed = Number(value);
  if (!Number.isSafeInteger(parsed) || parsed < 1 || parsed > maximum) {
    throw httpError(400, `${field} must be between 1 and ${maximum}`);
  }
  return parsed;
}

function parseListQuery(query, { sortFields, defaultSort, defaultSortOrder = 'asc' }) {
  const page = parseInteger(query.page, 'page', 1, 10000);
  const limit = parseInteger(query.limit, 'limit', 20, 100);
  const sortBy = query.sortBy ?? defaultSort;
  if (typeof sortBy !== 'string' || !sortFields.includes(sortBy)) {
    throw httpError(400, 'Unsupported sort field');
  }

  const sortOrder = query.sortOrder ?? defaultSortOrder;
  if (typeof sortOrder !== 'string' || !['asc', 'desc'].includes(sortOrder)) {
    throw httpError(400, 'sortOrder must be asc or desc');
  }

  if (query.search !== undefined && typeof query.search !== 'string') {
    throw httpError(400, 'search must be a string');
  }
  const search = query.search?.trim() ?? '';
  if (search.length > 100) {
    throw httpError(400, 'search must be no longer than 100 characters');
  }

  return {
    page,
    limit,
    skip: (page - 1) * limit,
    sort: { [sortBy]: sortOrder === 'asc' ? 1 : -1 },
    search,
  };
}

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function paginatedResponse(data, total, { page, limit }) {
  return {
    data,
    pagination: {
      page,
      limit,
      total,
      pages: Math.ceil(total / limit),
    },
  };
}

module.exports = {
  assertQueryFields,
  escapeRegex,
  paginatedResponse,
  parseListQuery,
};
