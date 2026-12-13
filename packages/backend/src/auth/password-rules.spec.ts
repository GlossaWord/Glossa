import { isValidNewPassword } from './password-rules';

describe('isValidNewPassword', () => {
  it('counts code points for the minimum', () => {
    expect(isValidNewPassword('1234567')).toBe(false);
    expect(isValidNewPassword('12345678')).toBe(true);
    expect(isValidNewPassword('😀'.repeat(8))).toBe(true);
  });

  it('limits UTF-8 bytes to what bcrypt hashes', () => {
    expect(isValidNewPassword('a'.repeat(72))).toBe(true);
    expect(isValidNewPassword('a'.repeat(73))).toBe(false);
    expect(isValidNewPassword('😀'.repeat(18))).toBe(true); // 72 bytes
    expect(isValidNewPassword('😀'.repeat(19))).toBe(false);
  });

  it('does not depend on variation-selector handling', () => {
    expect(isValidNewPassword('❤️'.repeat(37))).toBe(false); // 222 bytes
    expect(isValidNewPassword('❤️'.repeat(12))).toBe(true); // 72 bytes
  });
});
