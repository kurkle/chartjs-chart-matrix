import { Chart } from 'chart.js'

describe('controller', () => {
  it('should be registered', () => {
    expect(Chart.controllers.matrix).toBeDefined()
    expect(Chart.registry.getElement('matrix')).toBeDefined()
  })

  it('should skip element updates when scales are missing', () => {
    const chart = window.acquireChart({
      data: {
        datasets: [
          {
            data: [{ x: 1, y: 1 }],
          },
        ],
      },
      options: {
        scales: {
          x: { type: 'linear' },
          y: { type: 'linear' },
        },
      },
      type: 'matrix',
    })
    const meta = chart.getDatasetMeta(0)
    const controller = meta.controller

    meta.xScale = null
    vi.spyOn(controller, 'resolveDataElementOptions').mockImplementation(() => {})

    expect(() => controller.updateElements(meta.data, 0, meta.data.length, 'default')).not.toThrow()
    expect(controller.resolveDataElementOptions).not.toHaveBeenCalled()
  })

  it.each(['x', 'y'])('excludes cells with no position from %s-axis interactions', (axis) => {
    const otherAxis = axis === 'x' ? 'y' : 'x'
    const point = { x: 1, y: 1 }
    const data = [point, { ...point, [otherAxis]: 'unavailable' }]
    const chart = window.acquireChart({
      data: { datasets: [{ data }] },
      options: {
        animation: false,
        scales: { x: { max: 2, min: 0 }, y: { max: 2, min: 0 } },
      },
      type: 'matrix',
    })
    const event = {
      native: new MouseEvent('mousemove'),
      x: chart.scales.x.getPixelForValue(point.x),
      y: chart.scales.y.getPixelForValue(point.y),
    }
    const hit = () => chart.getElementsAtEventForMode(event, axis, { intersect: false }, false)
    const meta = chart.getDatasetMeta(0)
    const cell = meta.data[1]
    const draw = vi.spyOn(cell, 'draw')

    expect(hit().map(({ index }) => index)).toEqual([0])
    chart.draw()
    expect(draw).not.toHaveBeenCalled()
    meta.controller.updateElements(meta.data, 0, meta.data.length, 'reset')
    expect(cell.skip).toBe(true)

    data[1] = { ...point }
    chart.update('none')

    expect(hit().map(({ index }) => index)).toEqual([0, 1])
    expect(draw).toHaveBeenCalled()
  })

  it('should use scale base pixels in reset mode', () => {
    const chart = window.acquireChart({
      data: {
        datasets: [
          {
            data: [{ x: 1, y: 1 }],
          },
        ],
      },
      options: {
        scales: {
          x: { type: 'linear' },
          y: { type: 'linear' },
        },
      },
      type: 'matrix',
    })
    const meta = chart.getDatasetMeta(0)

    vi.spyOn(meta.xScale, 'getBasePixel')
    vi.spyOn(meta.yScale, 'getBasePixel')

    meta.controller.updateElements(meta.data, 0, meta.data.length, 'reset')

    expect(meta.xScale.getBasePixel).toHaveBeenCalled()
    expect(meta.yScale.getBasePixel).toHaveBeenCalled()
  })
})
