import { describe, expect, it } from 'vitest';
import {
  DRAFT_SERVICE_COPY,
  PLACEHOLDER_SERVICE_AREAS,
  SEED_BUSINESS_PROFILE_ID,
  SEED_SERVICES,
} from '../../prisma/seed-data';

// The dev seed's data (no database needed). Business facts are never invented:
// services carry a name, slug and one-line description plus draft page copy
// that describes the service and the process only; towns only their name,
// state and county.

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

  it('carry only id, slug, name and shortDescription (no pricing or images)', () => {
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

describe('draft service page copy', () => {
  const entries = Object.entries(DRAFT_SERVICE_COPY);

  it('exists for every seeded service and nothing else', () => {
    expect(Object.keys(DRAFT_SERVICE_COPY).sort()).toEqual(SEED_SERVICES.map((service) => service.slug).sort());
  });

  it('has 2–4 short paragraphs and 3–4 process steps per service', () => {
    for (const [, copy] of entries) {
      const paragraphs = copy.longDescription.split('\n\n');
      expect(paragraphs.length).toBeGreaterThanOrEqual(2);
      expect(paragraphs.length).toBeLessThanOrEqual(4);
      for (const paragraph of paragraphs) {
        expect(paragraph.trim()).toBe(paragraph);
        expect(paragraph).not.toBe('');
        expect(paragraph.length).toBeLessThan(260);
      }
      expect(copy.processSteps.length).toBeGreaterThanOrEqual(3);
      expect(copy.processSteps.length).toBeLessThanOrEqual(4);
      for (const step of copy.processSteps) {
        expect(Object.keys(step).sort()).toEqual(['body', 'title']);
        expect(step.title.trim()).not.toBe('');
        expect(step.body.trim()).not.toBe('');
      }
    }
  });

  it('is plain paragraphs: no lists (what goes and what stays is an owner fact), headings, links or HTML', () => {
    for (const [, copy] of entries) {
      expect(copy.longDescription).not.toMatch(/^\s*([-*+]|\d+[.)])\s/m);
      expect(copy.longDescription).not.toMatch(/^#|\[[^\]]*\]\(|<|>/m);
    }
  });

  it('makes no claim the owner has not confirmed', () => {
    const copy = entries
      .flatMap(([, entry]) => [entry.longDescription, ...entry.processSteps.flatMap((step) => [step.title, step.body])])
      .join(' ');
    expect(copy).not.toMatch(
      /\$|\d|same[- ]day|same[- ]week|next[- ]day|today|tonight|tomorrow|hours?\b|minutes?\b|within|licen[cs]ed|insured|guarantee|\beco|green[- ]|recycl|donat|landfill|percent|free\b|fast|quick|cheap|afford|best|rated|stars?\b|reviews?\b|photo|picture|text us|call us/i,
    );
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
