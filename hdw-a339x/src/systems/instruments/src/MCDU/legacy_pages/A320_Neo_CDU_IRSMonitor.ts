// Copyright (c) 2021-2023, 2025 FlyByWire Simulations
// SPDX-License-Identifier: GPL-3.0
import { NXSystemMessages } from '../messages/NXSystemMessages';
import { CDUIRSStatus } from './A320_Neo_CDU_IRSStatus';
import { LegacyFmsPageInterface } from '../legacy/LegacyFmsPageInterface';
import { Arinc429Register, Arinc429Word, RegisteredSimVar } from '@flybywiresim/fbw-sdk';
import { SimVarValueType } from '@microsoft/msfs-sdk';

export class CDUIRSMonitor {
  private static ir1MaintenanceWordVar = RegisteredSimVar.create('L:A32NX_ADIRS_IR_1_MAINT_WORD', SimVarValueType.Enum);
  private static ir1MaintenanceWord = Arinc429Register.empty();
  private static ir2MaintenanceWordVar = RegisteredSimVar.create('L:A32NX_ADIRS_IR_2_MAINT_WORD', SimVarValueType.Enum);
  private static ir2MaintenanceWord = Arinc429Register.empty();
  private static ir3MaintenanceWordVar = RegisteredSimVar.create('L:A32NX_ADIRS_IR_3_MAINT_WORD', SimVarValueType.Enum);
  private static ir3MaintenanceWord = Arinc429Register.empty();

  static ShowPage(mcdu: LegacyFmsPageInterface) {
    mcdu.clearDisplay();
    mcdu.page.Current = mcdu.page.IRSMonitor;

    this.populateAdiruMaintenanceWords();

    // CEB DSC-22_20-20-40. HDG SET is available only in reversionary ATT.
    const att = [this.ir1MaintenanceWord, this.ir2MaintenanceWord, this.ir3MaintenanceWord]
      .map((word) => word.bitValueOr(2, false));
    const hdg = (i: number) => att[i] ? 'HDG SET>[color]cyan' : '';
    // Keep the 3R action clear of the left-hand status on a 24-column CDU.
    const status = (i: number, word: Arinc429Register) => {
      if (!att[i]) {
        return this.getAdiruStatusMessage(word);
      }
      const heading = Arinc429Word.fromSimVarValue('L:A32NX_ADIRS_IR_' + (i + 1) + '_HEADING');
      return heading.isNormalOperation() ? String(Math.round(heading.value) % 360).padStart(3, '0') + '°' : '---°';
    };
    att.forEach((enabled, index) => {
      if (!enabled) {
        return;
      }
      mcdu.onRightInput[index] = (value) => {
        if (!/^[0-9]{1,3}$/.test(value) || Number(value) > 360) {
          mcdu.setScratchpadMessage(NXSystemMessages.entryOutOfRange);
          return;
        }
        SimVar.SetSimVarValue('L:A32NX_A339_ADIRS_' + (index + 1) + '_SET_HDG', 'number', Number(value) || 360);
      };
    });
    mcdu.setTemplate([
      ['IRS MONITOR'],
      [''],
      [`<IRS1\xa0{small}{green}${status(0, this.ir1MaintenanceWord)}{end}`, hdg(0)],
      [`\xa0${this.getAdiruStateMessage(this.ir1MaintenanceWord)}[color]green`],
      [`<IRS2\xa0{small}{green}${status(1, this.ir2MaintenanceWord)}{end}`, hdg(1)],
      [`\xa0${this.getAdiruStateMessage(this.ir2MaintenanceWord)}[color]green`],
      [`<IRS3\xa0{small}{green}${status(2, this.ir3MaintenanceWord)}{end}`, hdg(2)],
      [`\xa0${this.getAdiruStateMessage(this.ir3MaintenanceWord)}[color]green`],
    ]);
    mcdu.leftInputDelay[0] = () => {
      return mcdu.getDelaySwitchPage();
    };
    mcdu.onLeftInput[0] = () => {
      CDUIRSStatus.ShowPage(mcdu, 1);
    };
    mcdu.leftInputDelay[1] = () => {
      return mcdu.getDelaySwitchPage();
    };
    mcdu.onLeftInput[1] = () => {
      CDUIRSStatus.ShowPage(mcdu, 2);
    };
    mcdu.leftInputDelay[2] = () => {
      return mcdu.getDelaySwitchPage();
    };
    mcdu.onLeftInput[2] = () => {
      CDUIRSStatus.ShowPage(mcdu, 3);
    };

    // regular update due to showing dynamic data on this page
    mcdu.SelfPtr = setTimeout(() => {
      if (mcdu.page.Current === mcdu.page.IRSMonitor) {
        CDUIRSMonitor.ShowPage(mcdu);
      }
    }, mcdu.PageTimeout.Slow);
  }

  static populateAdiruMaintenanceWords() {
    this.ir1MaintenanceWord.set(this.ir1MaintenanceWordVar.get());
    this.ir2MaintenanceWord.set(this.ir2MaintenanceWordVar.get());
    this.ir3MaintenanceWord.set(this.ir3MaintenanceWordVar.get());
  }

  static getAdiruStatusMessage(irMaintenanceWord: Arinc429Register): string {
    if (irMaintenanceWord.isInvalid()) {
      return '';
    }

    if (irMaintenanceWord.bitValueOr(9, false)) {
      return 'IR FAULT';
    }
    if (irMaintenanceWord.bitValueOr(13, false)) {
      return 'EXCESS MOTION';
    }

    return '';
  }

  static getAdiruStateMessage(irMaintenanceWord: Arinc429Register): string {
    if (irMaintenanceWord.isInvalid()) {
      return 'INVAL';
    }

    if (irMaintenanceWord.bitValue(3)) {
      const align1Min = irMaintenanceWord.bitValue(16);
      const align2Min = irMaintenanceWord.bitValue(17);
      const align4Min = irMaintenanceWord.bitValue(18);
      if (align1Min || align2Min || align4Min) {
        let timeToAlign = 0;
        if (align1Min) {
          timeToAlign += 1;
        }
        if (align2Min) {
          timeToAlign += 2;
        }
        if (align4Min) {
          timeToAlign += 4;
        }
        return 'ALIGN TTN ' + timeToAlign;
      } else {
        return 'NAV';
      }
    } else if (irMaintenanceWord.bitValue(2)) {
      return 'ATT';
    }

    return '';
  }
}
