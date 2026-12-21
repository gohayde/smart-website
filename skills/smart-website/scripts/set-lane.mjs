#!/usr/bin/env node
// Records the lane in private/lane.txt so the lane receipt has a real output. Usage: node set-lane.mjs base|reference|scratch|template
import { writeFileSync, mkdirSync } from 'node:fs';
const l = process.argv[2];
if (!['base', 'reference', 'scratch', 'template'].includes(l)) { console.error('usage: set-lane.mjs base|reference|scratch|template'); process.exit(2); }
mkdirSync('private', { recursive: true }); writeFileSync('private/lane.txt', l + '\n'); console.log('lane: ' + l);
