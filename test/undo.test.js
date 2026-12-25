import fs from 'fs';
import os from 'os';
import path from 'path';

import undo from '../bin/migration/undo.js';

test('undo deletes the last migration and restores the backup state', async () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'sequelize-mig-undo-'));
  const migrationsDir = path.join(root, 'migrations');
  const modelsDir = path.join(root, 'models');
  fs.mkdirSync(migrationsDir);
  fs.mkdirSync(modelsDir);

  const migPath = path.join(migrationsDir, '20240101000001-demo.js');
  fs.writeFileSync(
    migPath,
    'module.exports = { info: { revision: 2 }, up: async () => {}, down: async () => {} };\n',
  );
  const statePath = path.join(migrationsDir, '_current.json');
  const backupPath = path.join(migrationsDir, '_current_bak.json');
  fs.writeFileSync(
    statePath,
    JSON.stringify({ revision: 2, tables: {}, path: statePath, backupPath }),
  );
  fs.writeFileSync(backupPath, JSON.stringify({ revision: 1, tables: {} }));

  await undo({
    logLevel: 3,
    pwdPath: root,
    ignoreSequelizerc: true,
    migrationsPath: 'migrations',
    modelsPath: 'models',
    delCurStt: true,
    delCurMig: true,
    renBakStt: true,
    force: false,
  });

  expect(fs.existsSync(migPath)).toBe(false);
  expect(fs.existsSync(backupPath)).toBe(false);
  expect(JSON.parse(fs.readFileSync(statePath, 'utf8')).revision).toBe(1);
});
