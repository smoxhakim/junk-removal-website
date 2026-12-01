import { afterEach, describe, expect, it, vi } from 'vitest';
import { findServiceAreas, groupByCounty } from './service-areas';
import type { AreaTown } from './site';

vi.mock('@/lib/prisma', () => ({ prisma: {} }));

afterEach(() => {
  vi.restoreAllMocks();
});

const warnings = () => vi.spyOn(console, 'warn').mockImplementation(() => {});

// Fictional towns.
const town = (name: string, county: string | null, state: string | null = 'MA'): AreaTown => ({
  slug: name.toLowerCase().replace(/\W+/g, '-'),
  name,
  state,
  county,
});

describe('findServiceAreas', () => {
  it('reads active towns with state and county, trimmed', async () => {
    const findMany = vi.fn().mockResolvedValue([
      { slug: 'fixtureville', name: ' Fixtureville ', state: 'ma ', county: ' Fixture County ' },
      { slug: 'sampletown', name: 'Sampletown', state: 'MA', county: null },
    ]);
    expect(await findServiceAreas({ serviceArea: { findMany } } as never)).toEqual([
      { slug: 'fixtureville', name: 'Fixtureville', state: 'MA', county: 'Fixture County' },
      { slug: 'sampletown', name: 'Sampletown', state: 'MA', county: null },
    ]);
    expect(findMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: { isActive: true }, select: { slug: true, name: true, state: true, county: true } }),
    );
  });

  it('skips a blank name, and leaves out a blank state or county instead of guessing', async () => {
    const warn = warnings();
    const findMany = vi.fn().mockResolvedValue([
      { slug: 'blank', name: '  ', state: 'MA', county: null },
      { slug: 'no-state', name: 'No State', state: ' ', county: '  ' },
    ]);
    expect(await findServiceAreas({ serviceArea: { findMany } } as never)).toEqual([
      { slug: 'no-state', name: 'No State', state: null, county: null },
    ]);
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('"blank" omitted'));
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('"no-state" shown without a state'));
  });
});

describe('groupByCounty', () => {
  it('has no groups without towns', () => {
    expect(groupByCounty([])).toEqual([]);
  });

  it('groups towns by county, counties and towns A to Z', () => {
    const groups = groupByCounty([
      town('Zed Town', 'Middlesex County'),
      town('Alpha', 'Suffolk County'),
      town('Beta', 'Middlesex County'),
      town('Gamma', 'Essex County'),
    ]);
    expect(groups.map((g) => [g.county, g.towns.map((t) => t.name)])).toEqual([
      ['Essex County', ['Gamma']],
      ['Middlesex County', ['Beta', 'Zed Town']],
      ['Suffolk County', ['Alpha']],
    ]);
  });

  it('puts towns without a county last, as one group', () => {
    const groups = groupByCounty([town('Plain B', null), town('Alpha', 'Suffolk County'), town('Plain A', null)]);
    expect(groups.map((g) => [g.county, g.towns.map((t) => t.name)])).toEqual([
      ['Suffolk County', ['Alpha']],
      [null, ['Plain A', 'Plain B']],
    ]);
  });

  it('treats one county written in two letter cases as one group', () => {
    const groups = groupByCounty([town('A', 'Suffolk County'), town('B', 'SUFFOLK COUNTY')]);
    expect(groups).toHaveLength(1);
    expect(groups[0].towns.map((t) => t.name)).toEqual(['A', 'B']);
  });

  it('returns plain data (the data cache stores JSON)', () => {
    const groups = groupByCounty([town('A', 'Suffolk County'), town('B', null)]);
    expect(JSON.parse(JSON.stringify(groups))).toEqual(groups);
  });
});
