// SPDX-License-Identifier: GPL-3.0
const fs = require('fs');

const path = 'build-common/src/systems/instruments/src/EFB/Localization/data/en.json';
const english = JSON.parse(fs.readFileSync(path, 'utf8'));
english.Performance.Takeoff.Messages.IncompleteCalculations = 'Incomplete calculations';
fs.writeFileSync(path, JSON.stringify(english, null, 2) + '\n');
