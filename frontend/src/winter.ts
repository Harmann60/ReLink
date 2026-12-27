import type { Network } from './engine'

// A second set of initial conditions for the same seven Kinnaur corridors.
// These hours are classroom assumptions. All solver requests send the active mask and hours.
const snow: Record<string, { hours: number; blocked: boolean }> = {
  'Chini approach': { hours: 3, blocked: true },
  'Hospital link': { hours: 1, blocked: false },
  'Sharbo road': { hours: 2, blocked: false },
  'Kalpa bends': { hours: 4, blocked: true },
  'Chungling road': { hours: 2, blocked: true },
  'Kothi link': { hours: 2, blocked: false },
  'Peo town road': { hours: 3, blocked: true },
}

export function snowDrill(network: Network): Network {
  if (network.id !== 'kalpa' || network.roads.length !== Object.keys(snow).length) {
    throw Error('Snow clearance needs the Kinnaur road network')
  }
  return {
    ...network,
    preset: 'snow',
    event: 'Snow clearance drill',
    roads: network.roads.map(road => {
      if (!snow[road.name]) throw Error('Missing winter estimate for ' + road.name)
      return { ...road, ...snow[road.name] }
    }),
  }
}
