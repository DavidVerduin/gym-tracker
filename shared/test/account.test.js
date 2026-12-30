import assert from 'node:assert/strict';
import test from 'node:test';
import fc from 'fast-check';
import { appLink, cleanCode, CODE_LETTERS, inviteLink, passwordProblem, readInvite, showCode, userProblem } from '../src/account.js';

test('T24-C6 · una contraseña nueva es larga y no se adivina fácil', () => {
  for (const bad of ['', 'corta', 'nueve-456', undefined, 12345678901]) assert.match(passwordProblem(bad) ?? '', /al menos 10/, String(bad));
  for (const bad of ['1234567890', '0987654321', 'aaaaaaaaaaaa', 'abababababab', 'password123', 'Password2026', 'contraseña1', 'Contraseña2026', 'qwertyuiop', 'qwerty123456', 'Madrid2026!', 'ogagym1234', 'gimnasio123', 'teamo12345', 'hola123456', 'abcdefghij', 'marta.gil1990', 'MARTA.GIL!!']) assert.match(passwordProblem(bad, 'marta.gil') ?? '', /adivinar/, bad);
  for (const good of ['nublado cuchara tren', 'clave-de-prueba', 'xK7-pq2Lm9', 'perro9verde!', 'ñandú con chándal', 'tortilla sin cebolla', '東京タワーは高いですね本当']) assert.equal(passwordProblem(good, 'marta.gil'), null, good);
  assert.match(passwordProblem('x7K-'.repeat(60)) ?? '', /larga/); assert.equal(passwordProblem('marta.gil1990', 'otra'), null, 'lo que es fácil para una persona puede no serlo para otra');
});
test('usuario: letras sin acento, números, punto y guiones', () => { for (const good of ['ana', 'marta.gil', 'pepe_2', 'a-b']) assert.equal(userProblem(good), null, good); for (const bad of ['', 'ab', 'Ana', 'mamá', 'con espacio', 'a'.repeat(31), '<b>']) assert.ok(userProblem(bad), bad); });

const code = fc.string({ unit: fc.constantFrom(...CODE_LETTERS), minLength: 12, maxLength: 12 });
test('un código se entiende se escriba como se escriba', () => {
  fc.assert(fc.property(code, (c) => { assert.equal(cleanCode(showCode(c)), c); assert.equal(cleanCode(` ${showCode(c).toLowerCase()} `), c); assert.equal(cleanCode(c.replaceAll('0', 'o').replaceAll('1', 'l')), c); }));
  for (const bad of ['', null, 'ABCD-EFGH', 'ABCD-EFGH-JKMN-P', 'UUUU-UUUU-UUUU', {}]) assert.equal(cleanCode(bad), null, String(bad));
});
test('T25-C3 · el enlace de una invitación da la dirección y el código, solo o entre más texto', () => {
  fc.assert(fc.property(code, fc.constantFrom('http://10.0.2.2:4600', 'https://gym.example.com', 'https://casa.ejemplo.ts.net:8460'), (c, server) => {
    for (const link of [inviteLink(server, c), appLink(server, c)]) for (const text of [link, `Te invito a Ogagym: ${link}\nCaduca el lunes`]) assert.deepEqual(readInvite(text), { server, code: c }, text);
  }));
  for (const bad of ['', 'gym.example.com', 'https://gym.example.com/invitacion', 'https://gym.example.com/invitacion#corto', 'http://gym.example.com/invitacion#ABCD-EFGH-JKMN', 'ogagym://invitacion?servidor=%&codigo=ABCD-EFGH-JKMN', 'ogagym://invitacion?servidor=javascript%3Aalert(1)&codigo=ABCD-EFGH-JKMN']) assert.equal(readInvite(bad), null, bad);
});
