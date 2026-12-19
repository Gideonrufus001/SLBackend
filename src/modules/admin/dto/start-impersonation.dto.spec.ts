import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { StartImpersonationDto } from './start-impersonation.dto';

describe('StartImpersonationDto (Issue #517)', () => {
  const createDto = (plain: Record<string, unknown>): StartImpersonationDto =>
    plainToInstance(StartImpersonationDto, plain);

  const getErrorProperties = async (
    plain: Record<string, unknown>,
  ): Promise<string[]> => {
    const dto = createDto(plain);
    const errors = await validate(dto);
    return errors.map((e) => e.property).sort();
  };

  describe('success path', () => {
    it('accepts a minimal payload with only targetUserId', async () => {
      const dto = createDto({ targetUserId: 'user-abc' });
      const errors = await validate(dto);

      expect(errors).toHaveLength(0);
      expect(dto.targetUserId).toBe('user-abc');
      expect(dto.durationSeconds).toBeUndefined();
      expect(dto.reason).toBeUndefined();
    });

    it('accepts a full valid payload', async () => {
      const dto = createDto({
        targetUserId: 'user-abc',
        durationSeconds: 3600,
        reason: 'Support investigation',
      });
      const errors = await validate(dto);

      expect(errors).toHaveLength(0);
      expect(dto.targetUserId).toBe('user-abc');
      expect(dto.durationSeconds).toBe(3600);
      expect(dto.reason).toBe('Support investigation');
    });

    it('accepts the minimum allowed durationSeconds (60)', async () => {
      const dto = createDto({ targetUserId: 'u1', durationSeconds: 60 });
      const errors = await validate(dto);

      expect(errors).toHaveLength(0);
      expect(dto.durationSeconds).toBe(60);
    });

    it('accepts the maximum allowed durationSeconds (86400)', async () => {
      const dto = createDto({ targetUserId: 'u1', durationSeconds: 86400 });
      const errors = await validate(dto);

      expect(errors).toHaveLength(0);
      expect(dto.durationSeconds).toBe(86400);
    });

    it('accepts an empty reason string as valid (IsString only checks type)', async () => {
      const dto = createDto({ targetUserId: 'u1', reason: '' });
      const errors = await validate(dto);

      expect(errors).toHaveLength(0);
    });
  });

  describe('invalid input', () => {
    it('rejects a missing targetUserId', async () => {
      expect(await getErrorProperties({})).toContain('targetUserId');
    });

    it('rejects an empty targetUserId', async () => {
      expect(await getErrorProperties({ targetUserId: '' })).toContain('targetUserId');
    });

    it('rejects a non-string targetUserId', async () => {
      expect(await getErrorProperties({ targetUserId: 123 })).toContain('targetUserId');
    });

    it('rejects durationSeconds below the minimum (59)', async () => {
      expect(
        await getErrorProperties({ targetUserId: 'u1', durationSeconds: 59 }),
      ).toContain('durationSeconds');
    });

    it('rejects durationSeconds above the maximum (86401)', async () => {
      expect(
        await getErrorProperties({ targetUserId: 'u1', durationSeconds: 86401 }),
      ).toContain('durationSeconds');
    });

    it('rejects a non-integer durationSeconds', async () => {
      expect(
        await getErrorProperties({ targetUserId: 'u1', durationSeconds: 3600.5 }),
      ).toContain('durationSeconds');
    });

    it('rejects a non-string reason', async () => {
      expect(
        await getErrorProperties({ targetUserId: 'u1', reason: 42 }),
      ).toContain('reason');
    });

    it('reports all invalid properties deterministically', async () => {
      expect(
        await getErrorProperties({ targetUserId: '', durationSeconds: 0, reason: 99 }),
      ).toEqual(['durationSeconds', 'reason', 'targetUserId']);
    });
  });
});
