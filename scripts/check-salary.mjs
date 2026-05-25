import assert from 'node:assert/strict'
import { calculateSalaryBreakup } from '../src/utils/salaryCalculator.js'

const male = calculateSalaryBreakup(87000, 'Male', '2026-06-01', { pfRequired: true })
assert.equal(male.basicMonthly, 43500)
assert.equal(male.hraMonthly, 26100)
assert.equal(male.medicalAllowanceMonthly, 8700)
assert.equal(male.conveyanceAllowanceMonthly, 8700)
assert.equal(male.specialAllowanceMonthly, 0)
assert.equal(male.ptMonthly, 200)
assert.equal(male.ptAnnual, 2500)
assert.equal(male.pfMonthly, 1800)
assert.equal(male.pfAnnual, 21600)
assert.equal(male.deductionsAnnual, 24100)
assert.equal(male.gratuityMonthly, 2092)
assert.equal(male.benefitsMonthly, 4392)
assert.equal(male.netPayableMonthly, 85000)
assert.equal(male.totalCtcMonthly, 91392)

const maleFebruary = calculateSalaryBreakup(20000, 'Male', '2027-02-01', { pfRequired: true })
assert.equal(maleFebruary.ptMonthly, 300)
assert.equal(maleFebruary.ptAnnual, 2500)
assert.equal(maleFebruary.pfMonthly, 1200)

const exemptFemale = calculateSalaryBreakup(24999, 'Female', '2027-02-01')
assert.equal(exemptFemale.ptMonthly, 0)
assert.equal(exemptFemale.ptAnnual, 0)

const eligibleFemale = calculateSalaryBreakup(25000, 'Female', '2027-02-01', { pfRequired: true })
assert.equal(eligibleFemale.ptMonthly, 300)
assert.equal(eligibleFemale.ptAnnual, 2500)
assert.equal(eligibleFemale.pfMonthly, 1500)

const roundedDown = calculateSalaryBreakup(10001, 'Female', '2027-03-01')
assert.equal(roundedDown.hraMonthly, 3000)

const roundedUp = calculateSalaryBreakup(10002, 'Female', '2027-03-01')
assert.equal(roundedUp.hraMonthly, 3001)

const withoutPf = calculateSalaryBreakup(87000, 'Male', '2026-06-01')
assert.equal(withoutPf.pfMonthly, 0)
assert.equal(withoutPf.deductionsMonthly, 200)
assert.equal(withoutPf.benefitsMonthly, 2592)

const withHostel = calculateSalaryBreakup(87000, 'Male', '2026-06-01', {
  pfRequired: true,
  hostelRequired: true,
})
assert.equal(withHostel.hostelMonthly, 1500)
assert.equal(withHostel.deductionsMonthly, 3500)
assert.equal(withHostel.netPayableMonthly, 83500)

console.log('Salary calculation checks passed.')
