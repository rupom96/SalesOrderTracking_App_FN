/* eslint-disable jsx-a11y/control-has-associated-label */
/* eslint-disable react/jsx-props-no-spreading */
/* eslint-disable react-refresh/only-export-components */
import { useEffect, useState } from 'react';
import { MdOutlineCancel } from 'react-icons/md';
import { useNavigate } from 'react-router-dom';
import { Autocomplete, Box, Modal, TextField } from '@mui/material';
import { BsShield } from 'react-icons/bs';
import axios from 'axios';
import { toast } from 'react-toastify';
import avatar from '../assets/data/avatar.jpg';
import Button from './Button';
import {
  useAppDispatch,
  useAppSelector,
} from '../../application/Redux/store/store.js';
import {
  IIsClicked,
  setAllFeatureIsClicked,
} from '../../application/Redux/slices/IsClickedSlice.js';
import { ILocationDto } from '../../domain/interfaces/UserInfoInterface.js';

const API_BASE_URL = window.API_BASE_URL;

interface ILoginCompany {
  buyerId: number;
  companyId: number;
  companyName: string;
}

const UserProfile = () => {
  const currentColor = useAppSelector((state) => state.currentColor.color);
  const dispatch = useAppDispatch();
  const navigate = useNavigate();

  const tempUserSession = localStorage.getItem('buyerInfo');
  const userSession = tempUserSession ? JSON.parse(tempUserSession) : null;

  let buyerInfo: any = null;
  const jsonbuyerInfoTemp = localStorage.getItem('buyerInfo');
  if (jsonbuyerInfoTemp) {
    buyerInfo = JSON.parse(jsonbuyerInfoTemp);
  }

  const logoutBtn = () => {
    const initialState: IIsClicked = {
      chat: false,
      cart: false,
      userProfile: false,
      notification: false,
    };

    dispatch(setAllFeatureIsClicked({ obj: initialState }));

    if (localStorage.getItem('buyerInfo')) {
      localStorage.removeItem('buyerInfo');
    }
    navigate('/');
  };

  const defaultCompany: ILoginCompany = {
    buyerId: buyerInfo?.buyerId || 0,
    companyId: buyerInfo?.companyId || 0,
    companyName: buyerInfo?.companyName || '',
  };

  const defaultLocation: ILocationDto = {
    locationId: buyerInfo?.locationId || 0,
    locationName: buyerInfo?.locationName || '',
  };

  const [loginCompanyOptionsComboBox, setLoginCompanyOptionsComboBox] =
    useState<ILoginCompany[]>([]);
  const [loginCompanyOutput, setLoginCompanyOutput] =
    useState<ILoginCompany | null>(defaultCompany);

  const [loginLocationOptionsComboBox, setLoginLocationOptionsComboBox] =
    useState<ILocationDto[]>([]);
  const [loginLocationOutput, setLoginLocationOutput] =
    useState<ILocationDto | null>(defaultLocation);

  const [showCompanyLocationDiv, setShowCompanyLocationDiv] =
    useState<boolean>(false);

  useEffect(() => {
    if (
      !buyerInfo?.userId ||
      buyerInfo?.buyerId
      // || !buyerInfo?.encryptedPassword
      // || !buyerInfo?.userToken
    ) {
      return;
    }

    axios
      .get(`${API_BASE_URL}/Login/getCompanyByUserNamePassword`, {
        params: {
          userName: buyerInfo?.userName,
          // password: buyerInfo?.encryptedPassword,
        },
        // headers: {
        //   Authorization: `Bearer ${buyerInfo?.userToken || ''}`,
        // },
      })
      .then((response: any) => {
        setLoginCompanyOptionsComboBox(response.data || []);

        return axios.get(
          `${API_BASE_URL}/Login/getLocationByUserNamePasswordCompanyId`,
          {
            params: {
              userName: buyerInfo?.userName,
              // password: buyerInfo?.encryptedPassword,
              companyId: buyerInfo?.companyId,
            },
            // headers: {
            //   Authorization: `Bearer ${buyerInfo?.userToken || ''}`,
            // },
          }
        );
      })
      .then((response2: any) => {
        setLoginLocationOptionsComboBox(response2?.data || []);
      })
      .catch((error: any) => {
        console.error(error);
        toast.error('Failed to load company/location options');
      });
  }, []);

  const changeSessionInfosFunct = (
    selectedCompany: ILoginCompany | null,
    selectedLocation: ILocationDto | null
  ) => {
    if (!selectedCompany) {
      toast.error('Select a company to change current company');
      return;
    }

    if (!selectedLocation) {
      toast.error('Select a location to change current location');
      return;
    }

    if (!buyerInfo?.buyerId && buyerInfo?.userId && selectedCompany) {
      buyerInfo.buyerId = selectedCompany.buyerId;
      buyerInfo.companyId = selectedCompany.companyId;
      buyerInfo.companyName = selectedCompany.companyName;
      buyerInfo.locationId = selectedLocation.locationId;
      buyerInfo.locationName = selectedLocation.locationName;

      localStorage.setItem('buyerInfo', JSON.stringify(buyerInfo));
      window.location.reload();
    }
  };

  return (
    <div className="nav-item absolute right-1 top-16 bg-transparent border backdrop-blur dark:bg-[#42464D] p-8 rounded-lg w-96">
      <div className="flex justify-between items-center">
        <p className="font-semibold text-lg dark:text-gray-200">
          {buyerInfo?.buyerName ? 'Buyer Profile' : 'User Profile'}
        </p>
        <Button
          icon={<MdOutlineCancel />}
          color="rgb(153, 171, 180)"
          bgHoverColor="light-gray"
          size="2xl"
          borderRadius="50%"
        />
      </div>

      <div className="flex gap-5 items-center mt-6 border-color border-b-1 pb-6">
        <img
          className="rounded-full h-24 w-24"
          src={avatar}
          alt="user-profile"
        />
        <div>
          <p className="font-semibold text-xl dark:text-gray-200">
            {userSession?.buyerName || userSession?.userName || 'Not Found'}
          </p>
          <p className="text-gray-500 text-sm dark:text-gray-400">
            Company: {userSession?.companyName || 'Not Found'}
          </p>
          {!buyerInfo?.buyerId && buyerInfo?.userId ? (
            <p className="text-gray-500 text-sm dark:text-gray-400">
              Location: {userSession?.locationName || 'Not Found'}
            </p>
          ) : null}
        </div>
      </div>

      {!buyerInfo?.buyerId && buyerInfo?.userId ? (
        <div>
          <div className="border-b-1 border-color p-4 hover:bg-light-gray cursor-pointer dark:hover:bg-[#42464D]">
            <div
              className="flex gap-5"
              onClick={() => {
                setShowCompanyLocationDiv((prev) => !prev);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  setShowCompanyLocationDiv((prev) => !prev);
                }
              }}
              role="button"
              tabIndex={0}
            >
              <div
                style={{
                  color: 'rgb(0, 194, 146)',
                  backgroundColor: 'rgb(235, 250, 242)',
                }}
                className="text-xl rounded-lg p-3 hover:bg-light-gray flex items-center"
              >
                <BsShield />
              </div>

              <div>
                <p className="font-semibold dark:text-gray-200">
                  Change Company & Location
                </p>
                <p className="text-gray-500 text-sm dark:text-gray-400">
                  Current company: {buyerInfo?.companyName || 'Not Found'}
                </p>
                <p className="text-gray-500 text-sm dark:text-gray-400">
                  Current Location: {buyerInfo?.locationName || 'Not Found'}
                </p>
              </div>
            </div>

            <div
              className={showCompanyLocationDiv ? 'block mt-2' : 'hidden mt-2'}
            >
              <div className="mt-3">
                <Autocomplete
                  size="small"
                  options={loginCompanyOptionsComboBox ?? []}
                  value={loginCompanyOutput || null}
                  getOptionLabel={(option) =>
                    option?.companyName ? option.companyName : ''
                  }
                  onChange={(e, selectedOption) => {
                    if (selectedOption) {
                      setLoginCompanyOutput(selectedOption);
                      setLoginLocationOptionsComboBox([]);

                      axios
                        .get(
                          `${API_BASE_URL}/Login/getLocationByUserNamePasswordCompanyId`,
                          {
                            params: {
                              userName: buyerInfo?.userName,
                              // password: buyerInfo?.encryptedPassword,
                              companyId: selectedOption?.companyId,
                            },
                            // headers: {
                            //   Authorization: `Bearer ${
                            //     buyerInfo?.userToken || ''
                            //   }`,
                            // },
                          }
                        )
                        .then((response2: any) => {
                          setLoginLocationOutput(null);
                          setLoginLocationOptionsComboBox(response2.data || []);
                        })
                        .catch((error: any) => {
                          console.error(error);
                          toast.error('Failed to load location options');
                        });
                    }
                  }}
                  renderInput={(params) => (
                    <TextField
                      sx={{ width: '100%', marginTop: 1 }}
                      {...params}
                      InputProps={{
                        ...params.InputProps,
                        style: { fontSize: 13 },
                      }}
                      InputLabelProps={{
                        ...params.InputLabelProps,
                        style: { fontSize: 14 },
                      }}
                      label="Company"
                      variant="outlined"
                    />
                  )}
                />
              </div>

              <div className="mt-3 grid grid-cols-12 gap-1">
                <div className="col-span-10">
                  <Autocomplete
                    size="small"
                    options={loginLocationOptionsComboBox || []}
                    value={loginLocationOutput || null}
                    getOptionLabel={(option) =>
                      option?.locationName ? option.locationName : ''
                    }
                    onChange={(e, selectedOption) => {
                      if (selectedOption) {
                        setLoginLocationOutput(selectedOption);
                      }
                    }}
                    renderInput={(params) => (
                      <TextField
                        sx={{ width: '100%', marginTop: 1 }}
                        {...params}
                        InputProps={{
                          ...params.InputProps,
                          style: { fontSize: 13 },
                        }}
                        InputLabelProps={{
                          ...params.InputLabelProps,
                          style: { fontSize: 14 },
                        }}
                        label="Location"
                        variant="outlined"
                      />
                    )}
                  />
                </div>

                <div className="col-span-2">
                  <button
                    type="button"
                    onClick={() => {
                      changeSessionInfosFunct(
                        loginCompanyOutput,
                        loginLocationOutput
                      );
                    }}
                    className="transform-all bg-transparent border rounded-md duration-300 hover:scale-105 transform-gpu focus:shadow-lg focus:outline-none hover:bg-slate-900 hover:text-white focus:ring-0 active:-translate-y-1 active:shadow-lg p-1 w-full hover:drop-shadow-xl"
                  >
                    <i className="fas fa-save" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      ) : null}

      <div className="mt-5">
        <button
          type="button"
          onClick={() => logoutBtn()}
          style={{
            backgroundColor: currentColor,
            color: 'white',
            borderRadius: '10px',
          }}
          className="transform-all duration-300 hover:scale-105 transform-gpu focus:shadow-lg focus:outline-none focus:ring-0 active:-translate-y-1 active:shadow-lg p-3 w-full hover:drop-shadow-xl"
        >
          Logout
        </button>
      </div>

      <Modal
        open={false}
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 10000000000,
        }}
      >
        <Box
          sx={{
            position: 'relative',
            width: '95vw',
            height: '95vh',
            backgroundColor: 'rgba(251, 255, 255, 0)',
            overflow: 'hidden',
          }}
          className="voucherGenModal"
        >
          <div className="flex justify-center">
            <div className="mt-[350px] bg-transparent">
              <div className="mt-10 ml-[-50px] px-3 text-left text-white bg-slate-700 rounded-full">
                Please Wait a bit...
              </div>
            </div>
          </div>
        </Box>
      </Modal>
    </div>
  );
};

export default UserProfile;
