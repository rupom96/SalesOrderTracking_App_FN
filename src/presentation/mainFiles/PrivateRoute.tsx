/* eslint-disable react/jsx-no-useless-fragment */
import { Navigate, useLocation } from 'react-router-dom';
import { saveLastRoute } from '../../application/Redux/slices/LastRouteSlice';
import { useAppDispatch } from '../../application/Redux/store/store';

const PrivateRoute: React.FC<{
  element: React.ReactNode;
}> = ({ element }) => {
  const dispatch = useAppDispatch();
  const location = useLocation();

  const buyerInfoRaw = localStorage.getItem('buyerInfo');
  const buyerInfo = buyerInfoRaw ? JSON.parse(buyerInfoRaw) : null;

  const isAuthenticatedBuyer = !!(buyerInfo?.buyerId || buyerInfo?.userId);

  if (!isAuthenticatedBuyer) {
    dispatch(saveLastRoute({ from: location }));
    return <Navigate to="/loginUsername" replace />;
  }

  return <>{element}</>;
};

export default PrivateRoute;
