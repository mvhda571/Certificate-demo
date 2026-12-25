import { useAwards } from '../../store/useAwardsStore'
import { Nishon } from './Nishon'

// O'quvchining o'z Nishoni: rangi (oddiy, kumush, oltin) saytning hamma joyida bir xil.
export function MyNishon(props) {
  return <Nishon {...props} skin={useAwards()?.skin || 'oddiy'}/>
}
