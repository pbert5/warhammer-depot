import { describe, expect, it } from 'vitest';
import { encodeVehicle, gorkVehicleReference, vehicleLabel } from './gork-vehicles';

describe('Gorkamorkamunda vehicle rules', () => {
  it('keeps a configured loadout reversible while presenting a readable label', () => {
    const encoded = encodeVehicle({
      label: 'Da Really Long Mek Wagon',
      chassis: 'Medium',
      locomotion: 'Tracked',
      gun: 'Rokkit Launcha',
      mount: 'turret',
      upgrades: ['Armour Plating', 'Skullz'],
      melee: ''
    });
    expect(encoded).toMatch(/^GM26\|/);
    expect(vehicleLabel(encoded)).toBe(
      'Da Really Long Mek Wagon · Medium Tracked · Turreted Rokkit Launcha · Armour Plating · Skullz'
    );
  });

  it('leaves legacy free-form vehicle names intact', () => {
    expect(vehicleLabel('my old trukk · Wheeled · Shoota')).toBe('my old trukk · Wheeled · Shoota');
    expect(() => vehicleLabel('GM26|%ZZ|M|W|-|F|-|-')).not.toThrow();
  });

  it('publishes chassis restrictions and effects for the reference screen', () => {
    expect(gorkVehicleReference.chassis.Light.cost).toBe(85);
    expect(gorkVehicleReference.chassis.Heavy.cost).toBe(195);
    expect(gorkVehicleReference.upgrades.find((u) => u.name === 'Armour Plating')).toMatchObject({
      cost: 25
    });
    expect(gorkVehicleReference.rules.join(' ')).toContain('open-topped');
  });
});
