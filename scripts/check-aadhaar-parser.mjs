import assert from 'node:assert/strict'
import { extractAadhaarFields } from '../src/utils/aadhaarParser.js'

const misspelledLabel = extractAadhaarFields(`
Government of India
Sample Person
DOB: 01/01/1990
Female
Adress: C/O: Example Parent, Flat 12,
Sample Road, Thane, Maharashtra - 400601
1234 5678 9012
`)
assert.equal(misspelledLabel.address, 'C/O: Example Parent, Flat 12, Sample Road, Thane, Maharashtra - 400601')

const relationFallback = extractAadhaarFields(`
Government of India
Sample Person
DOB: 01/01/1990
Male
S/O: Example Parent, House 5
Sample Nagar, Mumbai - 400001
1234 5678 9012
`)
assert.equal(relationFallback.address, 'S/O: Example Parent, House 5, Sample Nagar, Mumbai - 400001')

console.log('Aadhaar address parsing checks passed.')
