import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { DiscountType } from '@prisma/client';
import { CreateCouponDto } from './create-coupon.dto';

describe('CreateCouponDto (Issue #526)', () => {
  const createDto = (plain: Record<string, unknown>): CreateCouponDto =>
    plainToInstance(CreateCouponDto, plain);

  const getErrorProperties = async (
    plain: Record<string, unknown>,
  ): Promise<string[]> => {
    const dto = createDto(plain);
    const errors = await validate(dto);
    return errors.map((e) => e.property).sort();
  };

  const validPercentageBase: Record<string, unknown> = {
    code: 'SAVE20',
    discountType: DiscountType.PERCENTAGE,
    discountValue: 20,
  };

  const validFixedBase: Record<string, unknown> = {
    code: 'FIXED10',
    discountType: DiscountType.FIXED,
    discountValue: 10,
  };

  describe('success path', () => {
    it('accepts a minimal PERCENTAGE coupon', async () => {
      const dto = createDto(validPercentageBase);
      const errors = await validate(dto);

      expect(errors).toHaveLength(0);
      expect(dto.code).toBe('SAVE20');
      expect(dto.discountType).toBe(DiscountType.PERCENTAGE);
      expect(dto.discountValue).toBe(20);
    });

    it('accepts a minimal FIXED coupon', async () => {
      const dto = createDto(validFixedBase);
      const errors = await validate(dto);

      expect(errors).toHaveLength(0);
      expect(dto.discountType).toBe(DiscountType.FIXED);
    });

    it('trims whitespace from code', async () => {
      const dto = createDto({ ...validPercentageBase, code: '  SAVE20  ' });
      const errors = await validate(dto);

      expect(errors).toHaveLength(0);
      expect(dto.code).toBe('SAVE20');
    });

    it('accepts a full PERCENTAGE coupon with all optional fields', async () => {
      const expiresAt = new Date(Date.now() + 86_400_000).toISOString();
      const dto = createDto({
        ...validPercentageBase,
        maxRedemptions: 100,
        minOrderAmount: 5,
        expiresAt,
        courseId: 'course-xyz',
        isActive: true,
      });
      const errors = await validate(dto);

      expect(errors).toHaveLength(0);
      expect(dto.maxRedemptions).toBe(100);
      expect(dto.minOrderAmount).toBe(5);
      expect(dto.courseId).toBe('course-xyz');
      expect(dto.isActive).toBe(true);
    });

    it('accepts maxRedemptions of 0 (unlimited-style boundary)', async () => {
      const dto = createDto({ ...validPercentageBase, maxRedemptions: 0 });
      const errors = await validate(dto);

      expect(errors).toHaveLength(0);
    });

    it('accepts minOrderAmount of 0 (allowZero)', async () => {
      const dto = createDto({ ...validPercentageBase, minOrderAmount: 0 });
      const errors = await validate(dto);

      expect(errors).toHaveLength(0);
    });

    it('accepts a PERCENTAGE discountValue of exactly 100', async () => {
      const dto = createDto({ ...validPercentageBase, discountValue: 100 });
      const errors = await validate(dto);

      expect(errors).toHaveLength(0);
    });

    it('accepts code with hyphens and underscores', async () => {
      const dto = createDto({ ...validPercentageBase, code: 'MY_COUPON-2024' });
      const errors = await validate(dto);

      expect(errors).toHaveLength(0);
    });

    it('accepts isActive set to false', async () => {
      const dto = createDto({ ...validPercentageBase, isActive: false });
      const errors = await validate(dto);

      expect(errors).toHaveLength(0);
      expect(dto.isActive).toBe(false);
    });
  });

  describe('invalid input — required fields', () => {
    it('rejects a missing code', async () => {
      const { code: _code, ...rest } = validPercentageBase;
      expect(await getErrorProperties(rest)).toContain('code');
    });

    it('rejects an empty code', async () => {
      expect(await getErrorProperties({ ...validPercentageBase, code: '' })).toContain('code');
    });

    it('rejects a code shorter than 3 characters', async () => {
      expect(await getErrorProperties({ ...validPercentageBase, code: 'AB' })).toContain('code');
    });

    it('rejects a code longer than 50 characters', async () => {
      expect(
        await getErrorProperties({ ...validPercentageBase, code: 'A'.repeat(51) }),
      ).toContain('code');
    });

    it('rejects a code with invalid characters (spaces)', async () => {
      expect(await getErrorProperties({ ...validPercentageBase, code: 'SAVE 20' })).toContain('code');
    });

    it('rejects a missing discountType', async () => {
      const { discountType: _dt, ...rest } = validPercentageBase;
      expect(await getErrorProperties(rest)).toContain('discountType');
    });

    it('rejects an invalid discountType enum value', async () => {
      expect(
        await getErrorProperties({ ...validPercentageBase, discountType: 'INVALID' }),
      ).toContain('discountType');
    });

    it('rejects a missing discountValue', async () => {
      const { discountValue: _dv, ...rest } = validPercentageBase;
      expect(await getErrorProperties(rest)).toContain('discountValue');
    });

    it('rejects a non-positive discountValue', async () => {
      expect(
        await getErrorProperties({ ...validPercentageBase, discountValue: 0 }),
      ).toContain('discountValue');
    });

    it('rejects a negative discountValue', async () => {
      expect(
        await getErrorProperties({ ...validPercentageBase, discountValue: -5 }),
      ).toContain('discountValue');
    });

    it('rejects a non-numeric discountValue', async () => {
      expect(
        await getErrorProperties({ ...validPercentageBase, discountValue: 'twenty' }),
      ).toContain('discountValue');
    });
  });

  describe('invalid input — discount-type-specific rules', () => {
    it('rejects a PERCENTAGE discountValue above 100', async () => {
      expect(
        await getErrorProperties({ ...validPercentageBase, discountValue: 101 }),
      ).toContain('discountValue');
    });

    it('rejects a FIXED discountValue with more than 7 decimal places', async () => {
      expect(
        await getErrorProperties({ ...validFixedBase, discountValue: 1.00000001 }),
      ).toContain('discountValue');
    });
  });

  describe('invalid input — optional fields', () => {
    it('rejects a non-integer maxRedemptions', async () => {
      expect(
        await getErrorProperties({ ...validPercentageBase, maxRedemptions: 1.5 }),
      ).toContain('maxRedemptions');
    });

    it('rejects a negative maxRedemptions', async () => {
      expect(
        await getErrorProperties({ ...validPercentageBase, maxRedemptions: -1 }),
      ).toContain('maxRedemptions');
    });

    it('rejects a non-string courseId', async () => {
      expect(
        await getErrorProperties({ ...validPercentageBase, courseId: 123 }),
      ).toContain('courseId');
    });

    it('rejects a non-boolean isActive', async () => {
      expect(
        await getErrorProperties({ ...validPercentageBase, isActive: 'yes' }),
      ).toContain('isActive');
    });

    it('rejects a past expiresAt date', async () => {
      const pastDate = new Date(Date.now() - 86_400_000).toISOString();
      expect(
        await getErrorProperties({ ...validPercentageBase, expiresAt: pastDate }),
      ).toContain('expiresAt');
    });
  });
});
