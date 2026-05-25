function validMonthlySalary(value) {
  const normalized = String(value).replaceAll(',', '').trim()
  if (!normalized) return null
  const salary = Number(normalized)
  return Number.isFinite(salary) && salary >= 0 ? salary : null
}

function roundAmount(value) {
  const floorValue = Math.floor(value)
  const fraction = value - floorValue
  return fraction + 1e-9 >= 0.6 ? Math.ceil(value) : floorValue
}

function isFebruary(dateValue) {
  if (!dateValue) return false
  const date = new Date(`${dateValue}T00:00:00`)
  return !Number.isNaN(date.getTime()) && date.getMonth() === 1
}

export function formatSalaryAmount(value) {
  if (value === null || value === undefined) return ''
  return new Intl.NumberFormat('en-IN', {
    maximumFractionDigits: 2,
  }).format(value)
}

export function calculateSalaryBreakup(value, gender, dateOfJoining, options = {}) {
  const salaryMonthly = validMonthlySalary(value)
  if (salaryMonthly === null) return null
  const { pfRequired = false, hostelRequired = false } = options

  const basicMonthly = roundAmount(salaryMonthly * 0.5)
  const hraMonthly = roundAmount(salaryMonthly * 0.3)
  const medicalAllowanceMonthly = roundAmount(salaryMonthly * 0.1)
  const conveyanceAllowanceMonthly = roundAmount(salaryMonthly * 0.1)
  const specialAllowanceMonthly = 0
  const ptEligible = gender === 'Male' || (gender === 'Female' && salaryMonthly >= 25000)
  const ptMonthly = ptEligible ? (isFebruary(dateOfJoining) ? 300 : 200) : 0
  const ptAnnual = ptEligible ? 2500 : 0
  const pfMonthly = pfRequired ? roundAmount(Math.min(basicMonthly * 0.12, 1800)) : 0
  const pfAnnual = roundAmount(pfMonthly * 12)
  const hostelMonthly = hostelRequired ? 1500 : 0
  const hostelAnnual = hostelMonthly * 12
  const gratuityMonthly = roundAmount(basicMonthly * 0.0481)
  const gratuityAnnual = roundAmount(gratuityMonthly * 12)
  const mediclaimMonthly = 500
  const mediclaimAnnual = mediclaimMonthly * 12
  const deductionsMonthly = roundAmount(ptMonthly + pfMonthly + hostelMonthly)
  const deductionsAnnual = roundAmount(ptAnnual + pfAnnual + hostelAnnual)
  const benefitsMonthly = roundAmount(gratuityMonthly + mediclaimMonthly + pfMonthly)
  const benefitsAnnual = roundAmount(gratuityAnnual + mediclaimAnnual + pfAnnual)

  return {
    salaryMonthly,
    salaryAnnual: roundAmount(salaryMonthly * 12),
    basicMonthly,
    basicAnnual: roundAmount(basicMonthly * 12),
    hraMonthly,
    hraAnnual: roundAmount(hraMonthly * 12),
    medicalAllowanceMonthly,
    medicalAllowanceAnnual: roundAmount(medicalAllowanceMonthly * 12),
    conveyanceAllowanceMonthly,
    conveyanceAllowanceAnnual: roundAmount(conveyanceAllowanceMonthly * 12),
    specialAllowanceMonthly,
    specialAllowanceAnnual: 0,
    ptMonthly,
    ptAnnual,
    pfMonthly,
    pfAnnual,
    hostelMonthly,
    hostelAnnual,
    deductionsMonthly,
    deductionsAnnual,
    gratuityMonthly,
    gratuityAnnual,
    mediclaimMonthly,
    mediclaimAnnual,
    benefitsMonthly,
    benefitsAnnual,
    netPayableMonthly: roundAmount(salaryMonthly - deductionsMonthly),
    netPayableAnnual: roundAmount(salaryMonthly * 12 - deductionsAnnual),
    totalCtcMonthly: roundAmount(salaryMonthly + benefitsMonthly),
    totalCtcAnnual: roundAmount(salaryMonthly * 12 + benefitsAnnual),
  }
}

export function salaryMergeValues(breakup) {
  if (!breakup) return {}

  return Object.fromEntries(
    Object.entries({
      Salary_Monthly: breakup.salaryMonthly,
      Salary_Annual: breakup.salaryAnnual,
      Basic_Monthly: breakup.basicMonthly,
      Basic_Annual: breakup.basicAnnual,
      HRA_Monthly: breakup.hraMonthly,
      HRA_Annual: breakup.hraAnnual,
      Medical_Allowance_Monthly: breakup.medicalAllowanceMonthly,
      Medical_Allowance_Annual: breakup.medicalAllowanceAnnual,
      Conveyance_Allowance_Monthly: breakup.conveyanceAllowanceMonthly,
      Conveyance_Allowance_Annual: breakup.conveyanceAllowanceAnnual,
      Special_Allowance_Monthly: breakup.specialAllowanceMonthly,
      Special_Allowance_Annual: breakup.specialAllowanceAnnual,
      PT_Monthly: breakup.ptMonthly,
      PT_Annual: breakup.ptAnnual,
      PF_Monthly: breakup.pfMonthly,
      PF_Annual: breakup.pfAnnual,
      Hostel_Monthly: breakup.hostelMonthly,
      Hostel_Annual: breakup.hostelAnnual,
      Deductions_Monthly: breakup.deductionsMonthly,
      Deductions_Annual: breakup.deductionsAnnual,
      Gratuity_Monthly: breakup.gratuityMonthly,
      Gratuity_Annual: breakup.gratuityAnnual,
      Mediclaim_Monthly: breakup.mediclaimMonthly,
      Mediclaim_Annual: breakup.mediclaimAnnual,
      Benefits_Monthly: breakup.benefitsMonthly,
      Benefits_Annual: breakup.benefitsAnnual,
      Net_Payable_Monthly: breakup.netPayableMonthly,
      Net_Payable_Annual: breakup.netPayableAnnual,
      Total_CTC_Monthly: breakup.totalCtcMonthly,
      Total_CTC_Annual: breakup.totalCtcAnnual,
    }).map(([key, amount]) => [key, formatSalaryAmount(amount)]),
  )
}
