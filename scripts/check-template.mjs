import { readFile, writeFile } from 'node:fs/promises'
import Docxtemplater from 'docxtemplater'
import PizZip from 'pizzip'
import { calculateSalaryBreakup, salaryMergeValues } from '../src/utils/salaryCalculator.js'
import { normalizeCompatibilityTags } from '../src/utils/templateNormalizer.js'

const filename = process.argv[2]
const outputFilename = process.argv[3]
const pfRequired = process.argv.includes('--pf')
const hostelRequired = process.argv.includes('--hostel')

if (!filename) {
  throw new Error('Usage: node scripts/check-template.mjs path/to/template.docx [output.docx]')
}

const zip = new PizZip(await readFile(filename))
normalizeCompatibilityTags(zip, { pfRequired, hostelRequired })
const salaryValues = salaryMergeValues(calculateSalaryBreakup(87000, 'Male', '2026-06-01', { pfRequired, hostelRequired }))

const document = new Docxtemplater(zip, {
  delimiters: { start: '[', end: ']' },
  paragraphLoop: true,
  linebreaks: true,
  nullGetter: () => '',
})

document.render({
  Name: 'Brijesh Singh',
  Address: 'Example address',
  dt_tod: '25/05/2026',
  Gender: 'Mr.',
  Designation: 'Employee',
  Mon_CTC: '87,000',
  In_words: 'Eighty Seven Thousand Rupees Only',
  DOJ: '01/06/2026',
  Empid: 'EMP-001',
  notice_prd: 'Two months',
  'Professional Tax(PT)': 'Professional Tax(PT)',
  ...salaryValues,
})

const result = document.getZip().generate({ type: 'nodebuffer' })
if (outputFilename) await writeFile(outputFilename, result)
console.log(`Template generated successfully (${result.length} bytes).`)
