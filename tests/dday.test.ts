import { dday, ddayLabel, isUrgent, isNew } from '../src/shared/dday';

describe('dday (KST)', () => {
  it('KST 12-03 23:59 → D-3', () => {
    expect(dday('2026-12-06', new Date('2026-12-03T14:59:00Z'))).toBe(3);
  });
  it('KST 12-04 00:00 → D-2 (UTC로 계산하면 틀림)', () => {
    expect(dday('2026-12-06', new Date('2026-12-03T15:00:00Z'))).toBe(2);
  });
  it('마감 없음 → null', () => {
    expect(dday(null, new Date())).toBeNull();
  });
});

describe('ddayLabel', () => {
  it('labels', () => {
    expect(ddayLabel(0)).toBe('D-DAY');
    expect(ddayLabel(3)).toBe('D-3');
    expect(ddayLabel(-1)).toBe('마감');
    expect(ddayLabel(null)).toBe('상시');
  });
});

describe('isUrgent', () => {
  it('D-0~D-3만 임박', () => {
    expect(isUrgent(0)).toBe(true);
    expect(isUrgent(3)).toBe(true);
    expect(isUrgent(4)).toBe(false);
    expect(isUrgent(-1)).toBe(false);
    expect(isUrgent(null)).toBe(false);
  });
});

describe('isNew', () => {
  it('72시간 이내', () => {
    expect(isNew('2026-12-01T00:00:00Z', new Date('2026-12-03T23:59:00Z'))).toBe(true);
    expect(isNew('2026-11-30T00:00:00Z', new Date('2026-12-03T00:00:01Z'))).toBe(false);
  });
});
