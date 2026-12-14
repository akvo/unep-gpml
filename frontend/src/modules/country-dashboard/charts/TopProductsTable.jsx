import React from 'react'
import ProductsTable from './ProductsTable'

const TopProductsTable = ({ countryData, type, countryName }) => {
  if (!countryData) return null

  const rawRows = countryData['WTO_tables'] || []

  const exportSeparatorIdx = rawRows.findIndex(
    (r) => r.IMPORTS && String(r.IMPORTS).trim().toUpperCase() === 'EXPORTS'
  )

  let sectionRows
  if (exportSeparatorIdx === -1) {
    sectionRows = rawRows
  } else if (type === 'import') {
    sectionRows = rawRows.slice(0, exportSeparatorIdx)
  } else {
    sectionRows = rawRows.slice(exportSeparatorIdx + 1)
  }

  // Build rows: category group headers + data rows
  // Skip header rows where IMPORTS === "HS Code"
  const dataSource = []
  sectionRows.forEach((r, i) => {
    if (r.IMPORTS == null) return
    const val = String(r.IMPORTS).trim()
    if (val === 'HS Code') return
    if (isNaN(r.IMPORTS)) {
      // Category group header row
      dataSource.push({ key: `group-${i}`, _isGroup: true, _groupLabel: val })
    } else {
      dataSource.push({ ...r, key: i })
    }
  })

  const name = countryName || 'the country'
  const titleText =
    type === 'import'
      ? `Top plastic product categories imported into ${name} in 2022`
      : `Top plastic product categories exported from ${name} in 2022`

  return <ProductsTable dataSource={dataSource} title={titleText} />
}

export default TopProductsTable
