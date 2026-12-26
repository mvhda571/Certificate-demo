import { useAwards } from '../../store/useAwardsStore'
import { useUserStore } from '../../store/useUserStore'
import { getAccess } from '../../utils/premium'
import { Nishon } from './Nishon'

// O'quvchining o'z Nishoni: rangi (oddiy, kumush, oltin) va Pro obunaning tilla qalpog'i saytning hamma joyida bir xil.
export function MyNishon(props) {
  const pro = useUserStore(state => Boolean(getAccess(state.profile).pro))
  return <Nishon pro={pro} {...props} skin={useAwards()?.skin || 'oddiy'}/>
}
