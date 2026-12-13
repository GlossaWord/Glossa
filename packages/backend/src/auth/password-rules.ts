import { ValidateBy, ValidationOptions } from 'class-validator';

export const MIN_PASSWORD_CHARS = 8;
// bcrypt hashes only the first 72 bytes, so the real limit is bytes, not characters.
export const MAX_PASSWORD_BYTES = 72;

/** Characters are counted as Unicode code points and size as UTF-8 bytes; the web form uses the same two counts. */
export function isValidNewPassword(value: unknown): boolean {
  return (
    typeof value === 'string' &&
    [...value].length >= MIN_PASSWORD_CHARS &&
    Buffer.byteLength(value, 'utf8') <= MAX_PASSWORD_BYTES
  );
}

export function IsNewPassword(options?: ValidationOptions): PropertyDecorator {
  return ValidateBy(
    {
      name: 'isNewPassword',
      validator: {
        validate: isValidNewPassword,
        defaultMessage: () =>
          `password must have at least ${MIN_PASSWORD_CHARS} characters and at most ${MAX_PASSWORD_BYTES} bytes`,
      },
    },
    options,
  );
}
