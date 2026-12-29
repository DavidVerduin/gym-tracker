import assert from 'node:assert/strict';
import { test } from 'node:test';
import { PROTOCOL } from '../src/version.js';

test('el protocolo es un número entero', () => assert.ok(Number.isInteger(PROTOCOL) && PROTOCOL > 0));
