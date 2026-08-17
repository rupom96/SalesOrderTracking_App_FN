/* eslint-disable jsx-a11y/click-events-have-key-events */
/* eslint-disable jsx-a11y/no-static-element-interactions */
/* eslint-disable jsx-a11y/control-has-associated-label */
/* eslint-disable react/jsx-props-no-spreading */
import { CircularProgress } from '@mui/material';
import { useEffect, useMemo, useState } from 'react';
import { setPanelShow } from '../../../application/Redux/slices/ShowPanelSlice';
import { setNavbarShow } from '../../../application/Redux/slices/ShowNavbarSlice';
import { useAppDispatch } from '../../../application/Redux/store/store';
import { useGetSalesOrderDetailTrackingQuery } from '../../../infrastructure/api/SalesOrderTrackingApiSlice';
import './ProductAuthentication.css';

type Props = {};

type TSpecMap = Record<string, string>;

type TEyeValues = {
  type: string;
  sph1: string;
  sph2: string;
  cyl1: string;
  cyl2: string;
  axis1: string;
  axis2: string;
  additional: string;
};

const parseSpecificationValue = (specificationValue?: string): TSpecMap => {
  if (!specificationValue) return {};

  return specificationValue.split(',').reduce((acc: TSpecMap, item) => {
    const trimmedItem = item.trim();
    if (!trimmedItem) return acc;

    const separatorIndex = trimmedItem.indexOf('#');
    if (separatorIndex === -1) return acc;

    const key = trimmedItem.slice(0, separatorIndex).trim();
    const value = trimmedItem.slice(separatorIndex + 1).trim();

    if (key) {
      acc[key] = value;
    }

    return acc;
  }, {});
};

const formatDisplayValue = (value?: string, addPlus?: boolean): string => {
  const trimmed = value?.trim() || '';
  if (!trimmed) return '-';

  if (addPlus && !trimmed.startsWith('+') && !trimmed.startsWith('-')) {
    return `+${trimmed}`;
  }

  return trimmed;
};

const formatFocalType = (value?: string): string => {
  const trimmed = value?.trim() || '';
  if (!trimmed) return '-';

  const normalized = trimmed.toLowerCase().replace(/\s+/g, '');

  if (normalized === 'unifocal') return 'Uni Focal';
  if (normalized === 'bifocal') return 'Bi Focal';
  if (normalized === 'multifocal') return 'Multi Focal';
  if (normalized === 'progressive') return 'Progressive';

  return trimmed
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .replace(/\s+/g, ' ')
    .trim();
};

const ProductAuthentication = (_props: Props) => {
  const dispatch = useAppDispatch();

  const [detailOpen, setDetailOpen] = useState(false);
  const [customerOpen, setCustomerOpen] = useState(false);

  useEffect(() => {
    dispatch(setNavbarShow(false));
    dispatch(setPanelShow(false));
  }, [dispatch]);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setDetailOpen(false);
        setCustomerOpen(false);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  useEffect(() => {
    const hasOpenModal = detailOpen || customerOpen;
    const originalOverflow = document.body.style.overflow;

    if (hasOpenModal) {
      document.body.style.overflow = 'hidden';
    }

    return () => {
      document.body.style.overflow = originalOverflow;
    };
  }, [detailOpen, customerOpen]);

  const salesOrderId = useMemo(() => {
    const urlParams = new URLSearchParams(window.location.search);
    return (
      urlParams.get('salesOrderId') ||
      urlParams.get('SalesOrderId') ||
      urlParams.get('id') ||
      ''
    );
  }, []);

  const { data, isLoading, isFetching, isError } =
    useGetSalesOrderDetailTrackingQuery(
      { salesOrderId },
      {
        skip: !salesOrderId,
        refetchOnMountOrArgChange: true,
      }
    );

  const header = data?.salesOrderHeader;
  const detail = data?.salesOrderDetails?.[0];

  const specificationMap = useMemo(
    () => parseSpecificationValue(detail?.specificationValue || ''),
    [detail?.specificationValue]
  );

  const getSpecValue = (key: string): string => specificationMap[key] || '';

  const getEyeValues = (side: 'L' | 'R'): TEyeValues => ({
    type: getSpecValue(`Type(${side})`),
    sph1: getSpecValue(`SPH1(${side})`),
    sph2: getSpecValue(`SPH2(${side})`),
    cyl1: getSpecValue(`CYL1(${side})`),
    cyl2: getSpecValue(`CYL2(${side})`),
    axis1: getSpecValue(`AXIS1(${side})`),
    axis2: getSpecValue(`AXIS2(${side})`),
    additional: getSpecValue(`Additional(${side})`),
  });

  const leftEye = useMemo(
    () => getEyeValues('L'),
    [detail?.specificationValue]
  );

  const rightEye = useMemo(
    () => getEyeValues('R'),
    [detail?.specificationValue]
  );

  const focalTypeRaw = useMemo(
    () => getSpecValue('FocalType'),
    [detail?.specificationValue]
  );

  const focalType = useMemo(
    () => formatFocalType(focalTypeRaw),
    [focalTypeRaw]
  );

  const isProgressiveFocalType =
    focalTypeRaw.replace(/\s+/g, '').toLowerCase() === 'progressive';

  const sizeValue = useMemo(
    () => getSpecValue('Size'),
    [detail?.specificationValue]
  );

  const showSecondRow = useMemo(() => {
    const hasSecondValues = Boolean(
      leftEye.sph2 ||
      leftEye.cyl2 ||
      leftEye.axis2 ||
      rightEye.sph2 ||
      rightEye.cyl2 ||
      rightEye.axis2
    );

    const focalTypeRequiresTwoRows = /bifocal|progressive|multifocal/i.test(
      focalTypeRaw || ''
    );

    return hasSecondValues || focalTypeRequiresTwoRows;
  }, [
    focalTypeRaw,
    leftEye.axis2,
    leftEye.cyl2,
    leftEye.sph2,
    rightEye.axis2,
    rightEye.cyl2,
    rightEye.sph2,
  ]);

  const productNotes = useMemo(() => {
    const rawNote = detail?.productNote || '';

    return rawNote
      .split('*')
      .map((item) => item.trim())
      .filter(Boolean);
  }, [detail?.productNote]);

  const buyerPhones = useMemo(() => {
    const rawPhone = header?.buyerPhone || '';

    return rawPhone
      .split(/[,/;\n]+/)
      .map((item) => item.trim())
      .filter(Boolean);
  }, [header?.buyerPhone]);

  const productName = useMemo(() => {
    const rawName = detail?.productName || '-';
    return rawName.replace(/\s-\s*/g, '\n-');
  }, [detail?.productName]);

  const renderStateCard = (
    title: string,
    message: string,
    showLoader?: boolean
  ) => (
    <div className="pa-page">
      <div className="pa-card pa-state-card">
        {showLoader ? (
          <CircularProgress size={34} sx={{ color: '#8b5cf6' }} />
        ) : null}
        <div className="pa-state-title">{title}</div>
        <div className="pa-state-message">{message}</div>
      </div>
    </div>
  );

  if (!salesOrderId) {
    return renderStateCard(
      'Sales Order Not Found',
      'salesOrderId was not found in the URL. Open this page with a valid salesOrderId query parameter.'
    );
  }

  if (isLoading || isFetching) {
    return renderStateCard(
      'Loading Product Authentication',
      'Please wait...',
      true
    );
  }

  if (isError || !header || !detail) {
    return renderStateCard(
      'Unable to Load Data',
      'Sales order detail data could not be loaded for this sales order.'
    );
  }

  return (
    <div className="pa-page">
      <div className="pa-card">
        <div className="pa-card-shine" />

        <div className="pa-top-bar">
          {/* <div className="pa-brand-pill">
            <span className="pa-brand-dot" />
            <span className="pa-brand-label">Crizal Vision</span>
          </div> */}

          <div className="pa-verified-badge">Verified</div>
        </div>

        <div className="pa-title-block">
          <div className="pa-title-text-wrap">
            <span className="pa-auth-text">Authentic</span>
            <span className="pa-product-text">Product</span>
          </div>

          <div className="pa-check-wrap">
            <div className="pa-ripple" />
            <div className="pa-ripple2" />
            <div className="pa-check-ring" />

            <svg
              className="pa-check-svg"
              viewBox="0 0 70 70"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <defs>
                <linearGradient
                  id="paChkGrad"
                  x1="0%"
                  y1="0%"
                  x2="100%"
                  y2="100%"
                >
                  <stop offset="0%" stopColor="#10b981" />
                  <stop offset="100%" stopColor="#06b6d4" />
                </linearGradient>
              </defs>

              <path className="pa-check-path" d="M20 36 L30 46 L50 26" />
            </svg>
          </div>
        </div>

        <div className="pa-subtitle">
          Certified By {isProgressiveFocalType ? 'Novar' : 'Crizal Vision'}
        </div>

        {/* <div className="pa-order-row">
          <span className="pa-order-label">Order No</span>
          <span className="pa-order-divider" />
          <span className="pa-order-value">{header.salesOrderNo || '-'}</span>
        </div> */}

        <div className="pa-info-grid">
          <div className="pa-info-card pa-info-card-product">
            <div className="pa-info-card-label">Product Info</div>

            <div className="pa-info-product">{productName}</div>

            <div className="pa-meta-row">
              <div className="pa-meta-chip pa-meta-chip-primary">
                <span className="pa-meta-chip-label">Lens</span>
                <span className="pa-meta-chip-value">{focalType}</span>
              </div>

              {sizeValue ? (
                <div className="pa-meta-chip">
                  <span className="pa-meta-chip-label">Size</span>
                  <span className="pa-meta-chip-value">
                    {formatDisplayValue(sizeValue)}
                  </span>
                </div>
              ) : null}
            </div>

            {productNotes.length > 0 ? (
              <>
                <div className="pa-note-chip">Note</div>

                <div className="pa-benefits-wrap">
                  {productNotes.map((note, index) => (
                    <div
                      className="pa-benefit-item"
                      key={`${note}-${index + 1}`}
                    >
                      <span className="pa-b-icon">✦</span>
                      <span>{note}</span>
                    </div>
                  ))}
                </div>
              </>
            ) : null}
          </div>

          <div className="pa-info-card-customer">
            <button
              type="button"
              className="pa-customer-btn"
              onClick={() => setCustomerOpen(true)}
            >
              <div className="pa-customer-btn-left">
                <span className="pa-customer-btn-tag">Authorised Customer</span>
                <span className="pa-customer-btn-name">
                  {header.buyerName || '-'}
                </span>
                <span className="pa-customer-btn-sub">Tap to view details</span>
              </div>

              <div className="pa-customer-btn-icon">›</div>
            </button>
          </div>
        </div>

        <div className="pa-footer">
          <span className="pa-footer-note">Scan to verify authenticity</span>

          <button
            type="button"
            className="pa-detail-btn"
            onClick={() => setDetailOpen(true)}
          >
            Detail
          </button>
        </div>
      </div>

      <div
        className={`pa-overlay ${detailOpen ? 'active' : ''}`}
        onClick={(event) => {
          if (event.target === event.currentTarget) {
            setDetailOpen(false);
          }
        }}
      >
        <div className="pa-modal">
          <div className="pa-modal-header">
            <span className="pa-modal-title">Product Information</span>

            <button
              type="button"
              className="pa-modal-close"
              onClick={() => setDetailOpen(false)}
            >
              ✕
            </button>
          </div>

          <div className="pa-base-ipd-row">
            <div className="pa-bi-box">
              <span className="pa-bi-label">Base</span>
              <span className="pa-bi-value">
                {formatDisplayValue(getSpecValue('Base'))}
              </span>
            </div>

            <div className="pa-bi-box">
              <span className="pa-bi-label">IPD</span>
              <span className="pa-bi-value">
                {formatDisplayValue(getSpecValue('IPD'))}
              </span>
            </div>

            {sizeValue ? (
              <div className="pa-bi-box">
                <span className="pa-bi-label">Size</span>
                <span className="pa-bi-value">
                  {formatDisplayValue(sizeValue)}
                </span>
              </div>
            ) : null}

            {focalType !== '-' ? (
              <div className="pa-bi-box pa-bi-box-highlight">
                <span className="pa-bi-label">Lens Type</span>
                <span className="pa-bi-value">{focalType}</span>
              </div>
            ) : null}
          </div>

          <div className="pa-tables-grid">
            <div className="pa-lens-table-wrap">
              <div className="pa-lens-table-title">Left</div>

              <table className="pa-lens-table">
                <thead>
                  <tr>
                    <th>SPH</th>
                    <th>CYL</th>
                    <th>AXIS</th>
                  </tr>
                </thead>

                <tbody>
                  <tr>
                    <td>{formatDisplayValue(leftEye.sph1)}</td>
                    <td>{formatDisplayValue(leftEye.cyl1)}</td>
                    <td>{formatDisplayValue(leftEye.axis1)}</td>
                  </tr>

                  {showSecondRow ? (
                    <tr>
                      <td>{formatDisplayValue(leftEye.sph2)}</td>
                      <td>{formatDisplayValue(leftEye.cyl2)}</td>
                      <td>{formatDisplayValue(leftEye.axis2)}</td>
                    </tr>
                  ) : null}

                  <tr className="pa-add-row">
                    <td className="pa-add-label">Additional</td>
                    <td>{formatDisplayValue(leftEye.additional, true)}</td>
                    <td />
                  </tr>
                </tbody>
              </table>

              {leftEye.type ? (
                <div className="pa-thin-badge">{leftEye.type}</div>
              ) : null}
            </div>

            <div className="pa-lens-table-wrap">
              <div className="pa-lens-table-title">Right</div>

              <table className="pa-lens-table">
                <thead>
                  <tr>
                    <th>SPH</th>
                    <th>CYL</th>
                    <th>AXIS</th>
                  </tr>
                </thead>

                <tbody>
                  <tr>
                    <td>{formatDisplayValue(rightEye.sph1)}</td>
                    <td>{formatDisplayValue(rightEye.cyl1)}</td>
                    <td>{formatDisplayValue(rightEye.axis1)}</td>
                  </tr>

                  {showSecondRow ? (
                    <tr>
                      <td>{formatDisplayValue(rightEye.sph2)}</td>
                      <td>{formatDisplayValue(rightEye.cyl2)}</td>
                      <td>{formatDisplayValue(rightEye.axis2)}</td>
                    </tr>
                  ) : null}

                  <tr className="pa-add-row">
                    <td className="pa-add-label">Additional</td>
                    <td>{formatDisplayValue(rightEye.additional, true)}</td>
                    <td />
                  </tr>
                </tbody>
              </table>

              {rightEye.type ? (
                <div className="pa-thin-badge">{rightEye.type}</div>
              ) : null}
            </div>
          </div>
        </div>
      </div>

      <div
        className={`pa-overlay ${customerOpen ? 'active' : ''}`}
        onClick={(event) => {
          if (event.target === event.currentTarget) {
            setCustomerOpen(false);
          }
        }}
      >
        <div className="pa-modal">
          <div className="pa-modal-header">
            <span className="pa-modal-title">Authorised Customer</span>

            <button
              type="button"
              className="pa-modal-close"
              onClick={() => setCustomerOpen(false)}
            >
              ✕
            </button>
          </div>

          <div className="pa-cust-section">
            <div className="pa-cust-field">
              <div className="pa-cust-field-label">Business Name</div>
              <div className="pa-cust-field-value">
                {header.buyerName || '-'}
              </div>
            </div>

            <div className="pa-cust-field">
              <div className="pa-cust-field-label">Address</div>
              <div className="pa-cust-field-value">
                {header.buyerAddress || '-'}
              </div>
            </div>

            {header.buyerId ? (
              <div className="pa-cust-field">
                <div className="pa-cust-field-label">Buyer ID</div>
                <div className="pa-cust-field-value">{header.buyerId}</div>
              </div>
            ) : null}
          </div>

          <div className="pa-cust-field-label pa-cust-phone-title">
            Contact Numbers
          </div>

          {buyerPhones.length > 0 ? (
            buyerPhones.map((phone, index) => (
              <div className="pa-cust-phone-row" key={`${phone}-${index + 1}`}>
                <span className="pa-cust-phone-label">
                  {`Phone ${index + 1} :`}
                </span>
                <span className="pa-cust-phone-num">{phone}</span>
              </div>
            ))
          ) : (
            <div className="pa-cust-phone-row">
              <span className="pa-cust-phone-label">Phone :</span>
              <span className="pa-cust-phone-num">-</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default ProductAuthentication;
