import React from 'react'
import { Table, Typography } from 'antd'
import { t, Trans } from '@lingui/macro'
import { COLORS } from '../constants'

const { Title } = Typography

/**
 * Table of top product categories. `dataSource` rows are either category
 * headers ({ key, _isGroup: true, _groupLabel }) or products
 * ({ key, IMPORTS: HS code, __EMPTY: description, __EMPTY_1: value }).
 */
const ProductsTable = ({
  dataSource,
  title,
  sourceLabel = 'WTO 2023',
  sourceUrl = 'https://www.wto.org/',
}) => {
  const columns = [
    {
      title: t`HS Code`,
      dataIndex: 'IMPORTS',
      key: 'hs',
      width: 100,
      render: (val, row) => {
        if (row._isGroup) return { children: null, props: { colSpan: 0 } }
        return <strong>{val}</strong>
      },
    },
    {
      title: t`Description`,
      dataIndex: '__EMPTY',
      key: 'desc',
      render: (val, row) => {
        if (row._isGroup) {
          return {
            children: (
              <strong style={{ fontSize: '13px' }}>{row._groupLabel}</strong>
            ),
            props: { colSpan: 3 },
          }
        }
        return val
      },
    },
    {
      title: t`Value (Million USD)`,
      dataIndex: '__EMPTY_1',
      key: 'value',
      width:
        typeof window !== 'undefined' && window.innerWidth <= 768 ? 99 : 150,
      render: (val, row) => {
        if (row._isGroup) return { children: null, props: { colSpan: 0 } }
        return val
          ? parseFloat(val).toLocaleString(undefined, {
              maximumFractionDigits: 2,
            })
          : '-'
      },
    },
  ]

  return (
    <div>
      <Title
        level={4}
        style={{
          color: '#6236FF',
          marginBottom: 20,
          fontSize: '22px',
          fontWeight: 600,
        }}
      >
        {title}
      </Title>
      <Table
        dataSource={dataSource}
        columns={columns}
        pagination={false}
        size="small"
        scroll={{ x: true }}
        style={{ fontSize: '13px' }}
        className="data-table"
      />
      <div
        style={{
          textAlign: 'left',
          padding: '10px 0',
          color: COLORS.PRIMARY_DARK_BLUE,
          fontSize: '12px',
        }}
      >
        <Trans>Data source: </Trans>{' '}
        <a
          href={sourceUrl}
          target="_blank"
          rel="noopener noreferrer"
          style={{ color: COLORS.PRIMARY_DARK_BLUE, fontWeight: 'bold' }}
        >
          {sourceLabel}
        </a>
      </div>
    </div>
  )
}

export default ProductsTable
