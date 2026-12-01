import { describe, expect, it } from 'vitest';
import { PLACEHOLDER_SERVICE_AREAS, SEED_BUSINESS_PROFILE_ID, SEED_SERVICES } from '../../prisma/seed-data';

// The dev seed's data (no database needed). Business facts are never invented:
// services carry only a name, slug and one-line description; towns only their
// name, state and county.

describe('seed services', () => {
  it('are the six service types named in PRD.md Phase 1', () => {
    expect(SEED_SERVICES.map((service) => service.name)).toEqual([
      'Residential cleanouts',
      'Commercial cleanouts',
      'Furniture and appliance removal',
      'Estate and hoarding cleanouts',
      'Construction debris removal',
      'Yard waste removal',
    ]);
  });

  it('carry only id, slug, name and shortDescription (no pricing, long copy or images)', () => {
    for (const service of SEED_SERVICES) {
      expect(Object.keys(service).sort()).toEqual(['id', 'name', 'shortDescription', 'slug']);
      expect(service.slug).toMatch(/^[a-z]+(-[a-z]+)*$/);
      expect(service.shortDescription.trim()).not.toBe('');
    }
  });

  it('make no claim the owner has not confirmed', () => {
    const copy = SEED_SERVICES.map((service) => service.shortDescription).join(' ');
    expect(copy).not.toMatch(/\$|\d|same[- ]day|same[- ]week|licen[cs]ed|insured|guarantee|eco|free|fast|cheap|best/i);
  });
});

describe('placeholder service areas', () => {
  it('are real Greater Boston towns with state and county only', () => {
    expect(PLACEHOLDER_SERVICE_AREAS.map((area) => area.name)).toEqual([
      'Boston',
      'Brookline',
      'Cambridge',
      'Malden',
      'Medford',
      'Newton',
      'Quincy',
      'Somerville',
    ]);
    for (const area of PLACEHOLDER_SERVICE_AREAS) {
      expect(Object.keys(area).sort()).toEqual(['county', 'id', 'name', 'slug', 'state']);
      expect(area.state).toBe('MA');
      expect(['Suffolk County', 'Norfolk County', 'Middlesex County']).toContain(area.county);
      expect(area.slug).toBe(area.name.toLowerCase());
    }
  });
});

describe('seed ids', () => {
  it('are fixed and unique, so re-running the seed updates its own rows', () => {
    const ids = [SEED_BUSINESS_PROFILE_ID, ...SEED_SERVICES.map((s) => s.id), ...PLACEHOLDER_SERVICE_AREAS.map((a) => a.id)];
    expect(new Set(ids).size).toBe(ids.length);
    for (const id of ids) expect(id).toMatch(/^00000000-0000-4000-8000-0000000\d{5}$/);
  });
});
