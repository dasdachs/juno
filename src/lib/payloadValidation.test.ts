import { describe, expect, it } from 'vitest';
import { assertValidPayload, AVATAR_DATA_URL_PATTERN } from './payloadValidation';

const record = { id: 'r', type: 'note', createdAt: 1, updatedAt: 2, data: {}, tags: ['a'] };
const cycle = { id: 'c', cycleNumber: 1, startDate: 1 };
const profile = { id: 'primary', weekStartsOn: 1, createdAt: 1, updatedAt: 2 };
const payload = (over: object = {}) => ({ records: [record], cycles: [cycle], profile, ...over });
const withRecord = (over: object) => payload({ records: [{ ...record, ...over }] });

describe('import payload checks', () => {
  it('accepts a well-formed payload', () => {
    expect(() => assertValidPayload(payload())).not.toThrow();
  });

  it('rejects anything malformed', () => {
    const bad = {
      'not an object': null,
      'records not a list': payload({ records: {} }),
      'empty id': withRecord({ id: '' }),
      'unknown record type': withRecord({ type: 'weight' }),
      'non-finite time': withRecord({ updatedAt: Infinity }),
      'data not an object': withRecord({ data: [] }),
      'period without a day': withRecord({ type: 'period' }),
      'non-string tags': withRecord({ tags: [3] }),
      'cycle with a text date': payload({ cycles: [{ ...cycle, startDate: 'x' }] }),
      'invalid cycle origin': payload({ cycles: [{ ...cycle, derived: { start: 'false' } }] }),
      'another profile id': payload({ profile: { ...profile, id: 'other' } }),
      'non-text avatar': payload({ profile: { ...profile, avatarUrl: 5 } }),
    };
    for (const [name, value] of Object.entries(bad)) {
      expect(() => assertValidPayload(value), name).toThrow('File contents are invalid');
    }
  });

  it('allows only embedded raster avatars', () => {
    expect(AVATAR_DATA_URL_PATTERN.test('data:image/jpeg;base64,AAAA')).toBe(true);
    for (const url of ['https://example.org/y.jpg', 'data:image/svg+xml;base64,AAAA', 'data:image/png;base64,AA"onerror="x']) {
      expect(url).not.toMatch(AVATAR_DATA_URL_PATTERN);
    }
  });
});
