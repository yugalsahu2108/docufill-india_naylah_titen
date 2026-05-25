function flexibleToken(token) {
  const xmlBetweenCharacters = '(?:<[^>]+>)*'
  const escapedCharacters = [...token].map((character) => character.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
  return new RegExp(escapedCharacters.join(xmlBetweenCharacters), 'g')
}

function replaceVisibleText(xml, value, placeholder) {
  const escapedValue = value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  return xml.replace(new RegExp(`(<w:t(?:\\s[^>]*)?>)${escapedValue}(</w:t>)`, 'g'), `$1${placeholder}$2`)
}

function replaceValuesInRow(xml, rowLabel, replacements) {
  return xml.replace(/<w:tr[\s\S]*?<\/w:tr>/g, (row) => {
    if (!flexibleToken(rowLabel).test(row)) return row
    return replacements.reduce(
      (updatedRow, [value, placeholder]) => replaceVisibleText(updatedRow, value, placeholder),
      row,
    )
  })
}

function replaceFormulaValuesInRow(xml, rowLabel, replacements) {
  return xml.replace(/<w:tr[\s\S]*?<\/w:tr>/g, (row) => {
    if (!flexibleToken(rowLabel).test(row)) return row
    return replacements.reduce(
      (updatedRow, [value, placeholder]) => updatedRow.replace(flexibleToken(value), placeholder),
      row,
    )
  })
}

function replaceRowToken(row, token, replacement) {
  return row.replace(flexibleToken(token), replacement)
}

function configureOptionalSalaryRows(xml, { pfRequired = false, hostelRequired = false }) {
  const rowPattern = /<w:tr[\s\S]*?<\/w:tr>/g
  const rows = xml.match(rowPattern) || []
  const pfRows = rows.filter((row) => flexibleToken('Provident Fund (PF)').test(row) || flexibleToken('[PF_Monthly]').test(row))
  const sourcePfRow = pfRows[0]

  if (hostelRequired && sourcePfRow && !flexibleToken('Hostel').test(xml)) {
    let hostelRow = replaceRowToken(sourcePfRow, 'Provident Fund (PF)', 'Hostel')
    hostelRow = replaceRowToken(hostelRow, '[PF_Monthly]', '[Hostel_Monthly]')
    hostelRow = replaceRowToken(hostelRow, '[PF_Annual]', '[Hostel_Annual]')
    const deductionTotalRow = rows.find((row) => flexibleToken('[Deductions_Monthly]').test(row))
    if (deductionTotalRow) xml = xml.replace(deductionTotalRow, `${hostelRow}${deductionTotalRow}`)
  }

  if (pfRequired && sourcePfRow && pfRows.length === 1) {
    const mediclaimRow = rows.find((row) => flexibleToken('[Mediclaim_Monthly]').test(row))
    if (mediclaimRow) xml = xml.replace(mediclaimRow, `${mediclaimRow}${sourcePfRow}`)
  }

  if (!pfRequired) {
    xml = xml.replace(rowPattern, (row) =>
      flexibleToken('Provident Fund (PF)').test(row) || flexibleToken('[PF_Monthly]').test(row) ? '' : row,
    )
  }

  return xml
}

export function normalizeCompatibilityTags(zip, options = {}) {
  const contentFiles = Object.keys(zip.files).filter((path) => /^word\/(?:document|header\d+|footer\d+)\.xml$/.test(path))

  contentFiles.forEach((path) => {
    let xml = zip
      .file(path)
      .asText()
      .replace(flexibleToken('(In_words)'), '[In_words]')
      .replace(flexibleToken('one month notice'), '[notice_prd] notice')

    xml = replaceValuesInRow(xml, 'Basic', [
      ['34800', '[Basic_Monthly]'],
      ['417600', '[Basic_Annual]'],
    ])
    xml = replaceValuesInRow(xml, 'HRA', [
      ['17400', '[HRA_Monthly]'],
      ['208800', '[HRA_Annual]'],
    ])
    xml = replaceValuesInRow(xml, 'Medical  Allowance', [
      ['17400', '[Medical_Allowance_Monthly]'],
      ['208800', '[Medical_Allowance_Annual]'],
    ])
    xml = replaceValuesInRow(xml, 'Conveyance  Allowance', [
      ['8700', '[Conveyance_Allowance_Monthly]'],
      ['104400', '[Conveyance_Allowance_Annual]'],
    ])
    xml = replaceValuesInRow(xml, 'Special  Allowance', [
      ['8700', '[Special_Allowance_Monthly]'],
      ['104400', '[Special_Allowance_Annual]'],
    ])
    xml = replaceValuesInRow(xml, '1044000', [
      ['87000', '[Salary_Monthly]'],
      ['1044000', '[Salary_Annual]'],
    ])

    xml = replaceValuesInRow(xml, 'Provident Fund (PF)', [
      ['1800', '[PF_Monthly]'],
      ['21600', '[PF_Annual]'],
    ])
    xml = replaceValuesInRow(xml, '24100', [
      ['2000', '[Deductions_Monthly]'],
      ['24100', '[Deductions_Annual]'],
    ])
    xml = replaceValuesInRow(xml, 'Gratuity', [
      ['1675', '[Gratuity_Monthly]'],
      ['20100', '[Gratuity_Annual]'],
    ])
    xml = replaceValuesInRow(xml, 'Mediclaim', [
      ['500', '[Mediclaim_Monthly]'],
      ['6000', '[Mediclaim_Annual]'],
    ])
    xml = replaceValuesInRow(xml, '26100', [
      ['2175', '[Benefits_Monthly]'],
      ['26100', '[Benefits_Annual]'],
    ])
    xml = replaceValuesInRow(xml, 'NET PAYABLE', [
      ['85000', '[Net_Payable_Monthly]'],
      ['1019900', '[Net_Payable_Annual]'],
    ])
    xml = replaceValuesInRow(xml, 'Total Cost to Company', [
      ['89175', '[Total_CTC_Monthly]'],
      ['1070100', '[Total_CTC_Annual]'],
    ])

    xml = replaceValuesInRow(xml, 'Professional Tax(PT)', [
      ['200', '[PT_Monthly]'],
      ['2500', '[PT_Annual]'],
    ])

    xml = replaceFormulaValuesInRow(xml, 'Basic', [
      ['[User_sal*50%]*12', '[Basic_Annual]'],
      ['[User_sal*50%]', '[Basic_Monthly]'],
    ])
    xml = replaceFormulaValuesInRow(xml, 'HRA', [
      ['[User_sal*30%]*12', '[HRA_Annual]'],
      ['[User_sal*30%]', '[HRA_Monthly]'],
    ])
    xml = replaceFormulaValuesInRow(xml, 'Medical', [
      ['[User_sal*10%]*12', '[Medical_Allowance_Annual]'],
      ['[User_sal*10%]', '[Medical_Allowance_Monthly]'],
    ])
    xml = replaceFormulaValuesInRow(xml, 'Conveyance', [
      ['[User_sal*10%]*12', '[Conveyance_Allowance_Annual]'],
      ['[User_sal*10%]', '[Conveyance_Allowance_Monthly]'],
    ])
    xml = replaceFormulaValuesInRow(xml, 'Special', [
      ['[User_sal*10%]*12', '[Special_Allowance_Annual]'],
      ['[User_sal*10%]', '[Special_Allowance_Monthly]'],
    ])
    xml = replaceFormulaValuesInRow(xml, 'Total fixed', [
      ['[User_sal]*12', '[Salary_Annual]'],
      ['[User_sal]', '[Salary_Monthly]'],
    ])
    xml = replaceFormulaValuesInRow(xml, 'Provident Fund', [
      ['[Min([User_sal*50%]*12%,1800)]', '[PF_Monthly]'],
      ['[User_sal*50%]*12% *12', '[PF_Annual]'],
    ])
    xml = replaceFormulaValuesInRow(xml, 'Gratuity', [
      ['[User_sal*50%*4.81%]*12', '[Gratuity_Annual]'],
      ['[User_sal*50%*4.81%]', '[Gratuity_Monthly]'],
    ])

    xml = configureOptionalSalaryRows(xml, options)
    zip.file(path, xml)
  })
}
