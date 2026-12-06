import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import ProgressBar from './ProgressBar'

describe('ProgressBar', () => {
  it('shows percent and done / total from the server', () => {
    render(<ProgressBar progress={{ done: 11, total: 22, percent: 50 }} />)
    expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '50')
    expect(screen.getByText('50%')).toBeInTheDocument()
    expect(screen.getByText('11 / 22')).toBeInTheDocument()
  })

  it('shows an empty group as 0 / 0 without a percentage', () => {
    render(<ProgressBar progress={{ done: 0, total: 0, percent: 0 }} />)
    expect(screen.getByText('0 / 0')).toBeInTheDocument()
    expect(screen.queryByText('0%')).not.toBeInTheDocument()
  })

  it('does not round up: 99% stays 99%', () => {
    render(<ProgressBar progress={{ done: 199, total: 200, percent: 99 }} compact />)
    expect(screen.getByText('99%')).toBeInTheDocument()
    expect(screen.queryByText('199 / 200')).not.toBeInTheDocument()
  })
})
