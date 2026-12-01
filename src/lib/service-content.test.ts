import { describe, expect, it } from 'vitest';
import { getServiceItemLists, SERVICE_ITEM_LISTS } from './service-content';

describe('what goes and what stays (owner facts)', () => {
  it('holds no lists until the owner supplies them (nothing invented)', () => {
    expect(SERVICE_ITEM_LISTS).toEqual({});
    expect(getServiceItemLists('residential-cleanouts')).toBeNull();
  });

  it("returns the owner's lists for a service, trimmed, without blank entries", () => {
    const lists = { 'fixture-cleanouts': { goes: [' Fixture item ', ' '], stays: ['Fixture other item'] } };
    expect(getServiceItemLists('fixture-cleanouts', lists)).toEqual({ goes: ['Fixture item'], stays: ['Fixture other item'] });
    expect(getServiceItemLists('other-service', lists)).toBeNull();
  });

  it('treats an entry with only blank items as missing, and ignores inherited keys', () => {
    expect(getServiceItemLists('fixture', { fixture: { goes: [' '], stays: [] } })).toBeNull();
    expect(getServiceItemLists('constructor', {})).toBeNull();
    expect(getServiceItemLists('toString', {})).toBeNull();
  });
});
