import * as migration_20261202_153440_initial from './20261202_153440_initial';

export const migrations = [
  {
    up: migration_20261202_153440_initial.up,
    down: migration_20261202_153440_initial.down,
    name: '20261202_153440_initial'
  },
];
