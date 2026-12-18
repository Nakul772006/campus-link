import { randomInt } from 'crypto';

const ALPHABET = 'abcdefghijklmnopqrstuvwxyz0123456789';

/**
 * Generates a random lowercase alphanumeric short code using Node crypto.
 */
export const generateCode = (length = 6): string => {
  let code = '';

  for (let i = 0; i < length; i += 1) {
    code += ALPHABET[randomInt(0, ALPHABET.length)];
  }

  return code;
};
