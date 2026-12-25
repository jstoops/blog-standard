import { describe, expect, it } from 'vitest';
import { requireLocalUri } from './local-uri';

describe('requireLocalUri', () => {
  it.each([
    'mongodb://localhost',
    'mongodb://127.0.0.1:27017',
    'mongodb://[::1]:27017/',
    'mongodb://user:secret@localhost:27017/?replicaSet=rs0',
    'mongodb://localhost:27017,127.0.0.1:27018/',
  ])('accepts %s', (uri) => {
    expect(requireLocalUri(uri)).toBe(uri);
  });

  it.each([
    undefined,
    '',
    'mongodb+srv://localhost',
    'mongodb://db.example.com:27017',
    'mongodb://localhost.example.com',
    'mongodb://localhost:27017,db.example.com:27017/',
    'mongodb://localhost@db.example.com/',
    'mongodb://db.example.com/?host=localhost',
  ])('refuses %s', (uri) => {
    expect(() => requireLocalUri(uri)).toThrow(/TEST_MONGODB_URI/);
  });
});
