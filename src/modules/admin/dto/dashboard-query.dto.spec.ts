import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { DashboardQueryDto } from './dashboard-query.dto';

describe('DashboardQueryDto (Issue #516)', () => {
  const createDto = (plain: Record<string, unknown>): DashboardQueryDto =>
    plainToInstance(DashboardQueryDto, plain);

  const getErrorProperties = async (
    plain: Record<string, unknown>,
  ): Promise<string[]> => {
    const dto = createDto(plain);
    const errors = await validate(dto);
    return errors.map((e) => e.property).sort();
  };

  describe('success path', () => {
    it('accepts an empty query — both dates are optional', async () => {
      const dto = createDto({});
      const errors = await validate(dto);

      expect(errors).toHaveLength(0);
      expect(dto.startDate).toBeUndefined();
      expect(dto.endDate).toBeUndefined();
    });

    it('accepts a valid startDate and endDate ISO string pair', async () => {
      const dto = createDto({
        startDate: '2024-01-01',
        endDate: '2024-12-31',
      });
      const errors = await validate(dto);

      expect(errors).toHaveLength(0);
      expect(dto.startDate).toBe('2024-01-01');
      expect(dto.endDate).toBe('2024-12-31');
    });

    it('accepts full ISO 8601 datetime strings', async () => {
      const dto = createDto({
        startDate: '2024-01-01T00:00:00.000Z',
        endDate: '2024-12-31T23:59:59.999Z',
      });
      const errors = await validate(dto);

      expect(errors).toHaveLength(0);
    });

    it('accepts startDate alone', async () => {
      const dto = createDto({ startDate: '2024-06-01' });
      const errors = await validate(dto);

      expect(errors).toHaveLength(0);
      expect(dto.startDate).toBe('2024-06-01');
      expect(dto.endDate).toBeUndefined();
    });

    it('accepts endDate alone', async () => {
      const dto = createDto({ endDate: '2024-06-30' });
      const errors = await validate(dto);

      expect(errors).toHaveLength(0);
      expect(dto.endDate).toBe('2024-06-30');
      expect(dto.startDate).toBeUndefined();
    });
  });

  describe('invalid input', () => {
    it('rejects a non-date string for startDate', async () => {
      expect(await getErrorProperties({ startDate: 'not-a-date' })).toContain('startDate');
    });

    it('rejects a non-date string for endDate', async () => {
      expect(await getErrorProperties({ endDate: 'not-a-date' })).toContain('endDate');
    });

    it('rejects a numeric startDate', async () => {
      expect(await getErrorProperties({ startDate: 20240101 })).toContain('startDate');
    });

    it('rejects a numeric endDate', async () => {
      expect(await getErrorProperties({ endDate: 20241231 })).toContain('endDate');
    });

    it('reports both properties when both dates are invalid', async () => {
      expect(
        await getErrorProperties({ startDate: 'bad', endDate: 'bad' }),
      ).toEqual(['endDate', 'startDate']);
    });
  });
});
