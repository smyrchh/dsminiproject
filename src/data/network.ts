import type { NetworkEdge, NetworkNode } from '../types'

export const networkNodes: NetworkNode[] = [
  { id: 'RES', label: 'Reservoir', type: 'reservoir', x: 90, y: 230 },
  { id: 'J1', label: 'Junction A', type: 'junction', x: 230, y: 140 },
  { id: 'J2', label: 'Junction B', type: 'junction', x: 230, y: 320 },
  { id: 'P1', label: 'Pump 01', type: 'pump', x: 390, y: 92 },
  { id: 'P2', label: 'Pump 02', type: 'pump', x: 390, y: 230 },
  { id: 'P3', label: 'Pump 03', type: 'pump', x: 390, y: 368 },
  { id: 'F1', label: 'FRM-001', type: 'farm', x: 570, y: 70 },
  { id: 'F2', label: 'FRM-003', type: 'farm', x: 570, y: 160 },
  { id: 'F3', label: 'FRM-005', type: 'farm', x: 570, y: 250 },
  { id: 'F4', label: 'FRM-007', type: 'farm', x: 570, y: 340 },
  { id: 'F5', label: 'FRM-009', type: 'farm', x: 570, y: 430 },
  { id: 'J3', label: 'Junction C', type: 'junction', x: 760, y: 250 },
]
export const networkEdges: NetworkEdge[] = [
  { from: 'RES', to: 'J1' }, { from: 'RES', to: 'J2' }, { from: 'J1', to: 'P1' }, { from: 'J1', to: 'P2' }, { from: 'J2', to: 'P2' }, { from: 'J2', to: 'P3' }, { from: 'P1', to: 'F1' }, { from: 'P1', to: 'F2' }, { from: 'P2', to: 'F2' }, { from: 'P2', to: 'F3' }, { from: 'P3', to: 'F4' }, { from: 'P3', to: 'F5' }, { from: 'F2', to: 'J3' }, { from: 'F3', to: 'J3' }, { from: 'F4', to: 'J3' },
]
