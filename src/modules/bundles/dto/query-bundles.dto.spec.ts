import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { MAX_PAGE_SIZE } from '../../../common/dto/pagination-query.dto';
import { QueryBundlesDto } from './query-bundles.dto';

describe('QueryBundlesDto (Issue #523)', () => {
  const createDto = (plain: Record<string, unknown>): QueryBundlesDto =>
    plainToInstance(QueryBundlesDto, plain);

  const getErrorProperties = async (
    plain: Record<string, unknown>,
  ): Promise<string[]> => {
    const dto = createDto(plain);
    const errors = await validate(dto);
    return errors.map((e) => e.property).sort();
  };

  describe('success path', () => {
    it('accepts an empty query — all fields are optional', async () => {
      const dto = createDto({});
      const errors = await validate(dto);

      expect(errors).toHaveLength(0);
      expect(dto.instructorAddress).toBeUndefined();
      expect(dto.page).toBeUndefined();
      expect(dto.limit).toBeUndefined();
    });

    it('accepts a full valid payload', async () => {
      const dto = createDto({
        instructorAddress: 'GABCDE1234567890',
        page: 2,
        limit: 10,
      });
      const errors = await validate(dto);

      expect(errors).toHaveLength(0);
      expect(dto.instructorAddress).toBe('GABCDE1234567890');
      expect(dto.page).toBe(2);
      expect(dto.limit).toBe(10);
    });

    it('accepts instructorAddress without pagination fields', async () => {
      const dto = createDto({ instructorAddress: 'GSTELLAR' });
      const errors = await validate(dto);

      expect(errors).toHaveLength(0);
      expect(dto.instructorAddress).toBe('GSTELLAR');
    });

    it('coerces string page and limit from query-string', async () => {
      const dto = createDto({ page: '3', limit: '25' });
      const errors = await validate(dto);

      expect(errors).toHaveLength(0);
      expect(dto.page).toBe(3);
      expect(dto.limit).toBe(25);
    });

    it('accepts a limit equal to the maximum page size', async () => {
      const dto = createDto({ limit: MAX_PAGE_SIZE });
      const errors = await validate(dto);

      expect(errors).toHaveLength(0);
      expect(dto.limit).toBe(MAX_PAGE_SIZE);
    });
  });

  describe('invalid input', () => {
    it('rejects a non-string instructorAddress', async () => {
      expect(await getErrorProperties({ instructorAddress: 12345 })).toContain('instructorAddress');
    });

    it('rejects page below one', async () => {
      expect(await getErrorProperties({ page: 0 })).toContain('page');
    });

    it('rejects a negative page', async () => {
      expect(await getErrorProperties({ page: -1 })).toContain('page');
    });

    it('rejects limit below one', async () => {
      expect(await getErrorProperties({ limit: 0 })).toContain('limit');
    });

    it('rejects limit above the maximum page size', async () => {
      expect(await getErrorProperties({ limit: MAX_PAGE_SIZE + 1 })).toContain('limit');
    });

    it('rejects an unbounded limit', async () => {
      expect(await getErrorProperties({ limit: 999999 })).toContain('limit');
    });

    it('rejects non-numeric page and limit', async () => {
      expect(await getErrorProperties({ page: 'abc', limit: 'xyz' })).toEqual(['limit', 'page']);
    });

    it('reports all invalid properties together', async () => {
      expect(
        await getErrorProperties({ instructorAddress: 42, page: 0, limit: 0 }),
      ).toEqual(['instructorAddress', 'limit', 'page']);
    });
  });
});
