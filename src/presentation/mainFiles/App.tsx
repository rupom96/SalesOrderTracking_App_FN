import { BrowserRouter, Routes, Route } from 'react-router-dom';
import './App.css';

import { FiSettings } from 'react-icons/fi';
import { ThemeProvider, Tooltip, createTheme } from '@mui/material';
import { ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import { Suspense } from 'react';

import Sidebar from '../components/Sidebar';
import Navbar from '../components/Navbar';
import ThemeSettings from '../components/ThemeSettings';
import CacheBuster from '../components/cacheBusterFunct/cacheBuster';

import {
  useAppDispatch,
  useAppSelector,
} from '../../application/Redux/store/store';
import {
  IIsClicked,
  setAllFeatureIsClicked,
} from '../../application/Redux/slices/IsClickedSlice';
import {
  falsifyThemeSettings,
  truthifyThemeSettings,
} from '../../application/Redux/slices/ThemeSettingsSlice';
import { falsifyActiveMenu } from '../../application/Redux/slices/ActiveMenuSlice';

import PrivateRoute from './PrivateRoute';

import LoginUsernameLayer from '../pages/Login/LoginUsernameLayer';
import LoginPasswordLayer from '../pages/Login/LoginPasswordLayer';
import LoginPhoneLayer from '../pages/Login/LoginPhoneLayer';
import LoginOtpLayer from '../pages/Login/LoginOtpLayer';

import Dashboard from '../pages/DashBoard/Dashboard';
import SalesOrderTracking from '../pages/SalesOrderTracking/SalesOrderTracking';
import SalesOrderSummary from '../pages/SalesOrderSummary/SalesOrderSummary';

import ForgotPasswordCompanyLocationSelect from '../pages/Login/ForgotPasswordCompanyLocationSelect';
import SecretQuestion from '../pages/Login/SecretQuestion';
import ResetPassword from '../pages/Login/ResetPassword';
import ProductAuthentication from '../pages/ProductAuthentication/ProductAuthentication';

const App = () => {
  const activeMenu = useAppSelector((state) => state.activeMenu.active);
  const showPanel = useAppSelector((state) => state.showPanel.bool);
  const showNavbar = useAppSelector((state) => state.showNavbar.bool);
  const currentMode = useAppSelector((state) => state.currentMode.mode);
  const themeSettings = useAppSelector((state) => state.themeSettings.bool);
  const screenSize = useAppSelector((state) => state.screenSize.size);

  const dispatch = useAppDispatch();

  const hideAllOpened = () => {
    const initialState: IIsClicked = {
      chat: false,
      cart: false,
      userProfile: false,
      notification: false,
    };

    dispatch(falsifyThemeSettings());
    dispatch(setAllFeatureIsClicked({ obj: initialState }));

    if (activeMenu && screenSize && screenSize <= 900) {
      dispatch(falsifyActiveMenu());
    }
  };

  return (
    <div className={currentMode === 'Dark' ? 'dark' : ''}>
      <ThemeProvider
        theme={createTheme({
          palette: {
            mode: currentMode === 'Dark' ? 'dark' : 'light',
          },
        })}
      >
        <BrowserRouter>
          <div className="flex relative dark:bg-main-dark-bg">
            <div className="fixed right-4 bottom-4" style={{ zIndex: '1000' }}>
              <Tooltip title="Settings" placement="top-start" arrow>
                <button
                  type="button"
                  aria-label="Settings"
                  onClick={() => {
                    dispatch(truthifyThemeSettings());
                  }}
                  className="text-2xl p-3 hover:drop-shadow-2xl hover:scale-110 transform-all duration-300 hover:bg-light-gray text-white"
                  style={{ background: 'blue', borderRadius: '50%' }}
                >
                  <FiSettings />
                </button>
              </Tooltip>
            </div>

            {activeMenu ? (
              <div
                className={`w-72 fixed sidebar drop-shadow-lg bg-white dark:bg-secondary-dark-bg transition-all duration-300 ${
                  showPanel ? '' : 'hidden'
                }`}
                id="sidebarDiv"
              >
                <Sidebar />
              </div>
            ) : (
              <div
                className={`transition-all duration-300 w-0 drop-shadow-2xl bg-white dark:bg-secondary-dark-bg ${
                  showPanel ? '' : 'hidden'
                }`}
              >
                <Sidebar />
              </div>
            )}

            <div
              className={`dark:bg-main-dark-bg bg-main-bg min-h-screen w-full ${
                activeMenu && showPanel ? 'md:ml-72' : 'flex-2'
              }`}
            >
              <div
                className={`fixed md:static bg-main-bg dark:bg-main-dark-bg navbar w-full ${
                  showNavbar ? '' : 'hidden'
                }`}
              >
                <Navbar />
              </div>

              <div>
                {themeSettings && <ThemeSettings />}

                <div
                  onClick={hideAllOpened}
                  onKeyDown={hideAllOpened}
                  role="button"
                  tabIndex={0}
                >
                  <Suspense fallback={<h1>LOADING...</h1>}>
                    <Routes>
                      <Route
                        path="/"
                        element={<PrivateRoute element={<Dashboard />} />}
                      />
                      <Route
                        path="dashboard"
                        element={<PrivateRoute element={<Dashboard />} />}
                      />
                      <Route
                        path="salesOrderTracking"
                        element={
                          <PrivateRoute element={<SalesOrderTracking />} />
                        }
                      />
                      <Route
                        path="salesOrderSummary"
                        element={
                          <PrivateRoute element={<SalesOrderSummary />} />
                        }
                      />

                      <Route
                        path="loginUsername"
                        element={<LoginUsernameLayer />}
                      />
                      <Route
                        path="loginPasswordLayer"
                        element={<LoginPasswordLayer />}
                      />
                      <Route
                        path="loginPhoneLayer"
                        element={<LoginPhoneLayer />}
                      />
                      <Route path="loginOtpLayer" element={<LoginOtpLayer />} />

                      <Route
                        path="forgotPasswordCompanyLocationSelect"
                        element={<ForgotPasswordCompanyLocationSelect />}
                      />
                      <Route
                        path="secretQuestion"
                        element={<SecretQuestion />}
                      />

                      <Route
                        path="productAuthentication"
                        element={<ProductAuthentication />}
                      />

                      <Route path="resetPassword" element={<ResetPassword />} />
                    </Routes>
                  </Suspense>
                </div>
              </div>
            </div>
          </div>
        </BrowserRouter>

        <ToastContainer
          theme="colored"
          position="bottom-right"
          autoClose={3000}
          pauseOnHover
          draggable
          closeOnClick
          hideProgressBar={false}
          newestOnTop={false}
          pauseOnFocusLoss
          style={{ zIndex: 999999999999 }}
        />
      </ThemeProvider>

      <CacheBuster />
    </div>
  );
};

export default App;
