/* eslint-disable @typescript-eslint/naming-convention */
/* eslint-disable no-void */
/* eslint-disable react/jsx-no-useless-fragment */
/* eslint-disable no-nested-ternary */
/* eslint-disable react/jsx-pascal-case */
/* eslint-disable no-underscore-dangle */
/* eslint-disable no-param-reassign */
/* eslint-disable react/no-unstable-nested-components */
/* eslint-disable react/jsx-props-no-spreading */
/* eslint-disable jsx-a11y/control-has-associated-label */

import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  Autocomplete,
  Backdrop,
  Box,
  CircularProgress,
  IconButton,
  ListItemIcon,
  ListItemText,
  Menu,
  MenuItem,
  Modal,
  Popper,
  TextField,
  Tooltip,
  useMediaQuery,
  useTheme,
} from '@mui/material';
import { Delete } from '@mui/icons-material';
import CloseIcon from '@mui/icons-material/Close';
import EditIcon from '@mui/icons-material/Edit';
import InfoOutlinedIcon from '@mui/icons-material/InfoOutlined';
import MoreVertIcon from '@mui/icons-material/MoreVert';

import { DatePicker, LocalizationProvider } from '@mui/x-date-pickers';
import { AdapterDayjs } from '@mui/x-date-pickers/AdapterDayjs';
import dayjs, { Dayjs } from 'dayjs';
import Swal from 'sweetalert2';
import { toast } from 'react-toastify';

import {
  MaterialReactTable,
  MRT_ColumnDef,
  MRT_ShowHideColumnsButton,
  MRT_SortingState,
  MRT_TableInstance,
  MRT_ToggleFiltersButton,
  MRT_ToggleFullScreenButton,
  MRT_ToggleGlobalFilterButton,
  MRT_Virtualizer,
  useMaterialReactTable,
} from 'material-react-table';

import { Controller, useForm, useWatch } from 'react-hook-form';

import {
  IBuyerOption,
  IGetSalesOrderDetailTrackingDto,
  IProductInfoDto,
  IProductOption,
  IProjectOption,
  ISalesOrderDetailRow,
  ISalesOrderTrackingFormModel,
} from '../../../domain/interfaces/SalesOrderTrackingInterface';

import {
  useLazyGetBuyerCurrentFinancialInfoQuery,
  useLazyGetBuyerOptionsQuery,
  useLazyGetProductInfoQuery,
  useLazyGetProductPriceQuery,
  useLazyGetProductOptionsQuery,
  useLazyGetPaymentModeOptionsQuery,
  useLazyGetProjectByCompanyIdQuery,
  useLazyGetSalesOrderDetailTrackingQuery,
  useSaveSalesOrderMutation,
} from '../../../infrastructure/api/SalesOrderTrackingApiSlice';
import { IPaymentModeComboBox } from '../../../domain/interfaces/PaymentModeInterface';
import {
  ICreateSalesOrderCommand,
  ICreateSalesOrderDeliveryCommand,
  ICreateSalesOrderDetailCommand,
  ICreateSalesOrderDetailTaxCommand,
  IDeleteSalesOrderDetailCommand,
  ISalesOrderTrackingProcessCommandsVM,
  IUpdateSalesOrderCommand,
  IUpdateSalesOrderDetailCommand,
  IUpdateSalesOrderDetailTaxCommand,
} from '../../../domain/interfaces/SalesOrderInterface';

type Props = {
  salesOrderId?: string | null;
  salesOrderNo?: string | null;
  deliveryType?: string | null;
  buyerIdProps?: number | string | null;
  salesOrderApproved?: string | null;
};

type RowModalMode = 'add' | 'edit';
type ProductSpecificationComponentKey = 'spectacles-lens' | null;
type FocalType = 'UniFocal' | 'BiFocal' | 'Progressive';
type EyeSide = 'right' | 'left';
type LensSign = '+' | '-';

interface IRowModalFormModel {
  product: IProductOption | null;
  quantity: string;
  price: string;
}

interface ISignedLensValue {
  sign: LensSign;
  value: string;
}

interface ISpectacleLensEyeState {
  type: string;
  sph: ISignedLensValue;
  sph1: ISignedLensValue;
  sph2: ISignedLensValue;
  cyl: ISignedLensValue;
  cyl1: ISignedLensValue;
  cyl2: ISignedLensValue;
  axis: ISignedLensValue;
  axis1: ISignedLensValue;
  axis2: ISignedLensValue;
  additional: ISignedLensValue;
}

interface ISpectacleLensFormState {
  base: string;
  ipd: string;
  size: string;
  remarks: string;
  focalType: FocalType;
  right: ISpectacleLensEyeState;
  left: ISpectacleLensEyeState;
}

interface ISpectacleLensSpecificationFormProps {
  productName?: string | null;
  initialValue?: string | null;
  onSubmit: (serializedValue: string) => void;
  onClose: () => void;
  readOnly?: boolean;
}

const lensTypeOptions = [
  'Thin',
  'Paper Thin',
  'N-Thin',
  'R-Thin',
  'Rim Less',
  '2 MM',
  '2.5 MM',
  '3 MM',
  '1/2 MM',
  // 'Medium',
  // 'Regular',
  // 'Premium',
];
const deliveryTypeOptions = ['Normal', 'Express'];

const PRIMARY_BLUE = 'rgb(28, 100, 242)';
const PRIMARY_BLUE_DARK = 'rgb(28, 100, 242)';
const PRIMARY_BLUE_LIGHT = 'rgb(72, 110, 255)';
const PRIMARY_GRADIENT = `linear-gradient(90deg, ${PRIMARY_BLUE} 0%, ${PRIMARY_BLUE_LIGHT} 100%)`;
const BLUE_BORDER = 'rgba(28, 100, 242, 0.12)';
const BLUE_BG_SOFT = 'rgba(28, 100, 242, 0.035)';
const BLUE_BG_SOFT_STRONG = 'rgba(28, 100, 242, 0.06)';
const BLUE_TEXT_SOFT = 'rgba(28, 100, 242, 0.78)';

const getBuyerDisplayName = (buyer?: any | null) =>
  String(buyer?.name ?? buyer?.buyerName ?? '').trim();

const getBuyerAddress = (buyer?: any | null) =>
  String(buyer?.address ?? '').trim();

const getBuyerPhone = (buyer?: any | null) =>
  String(buyer?.phone ?? buyer?.phoneNo ?? '').trim();

const getBuyerRestLimit = (buyer?: any | null) =>
  Number(buyer?.restLimit ?? 0) || 0;

const makeEmptyDetailRow = (): ISalesOrderDetailRow => ({
  salesOrderDetailId: null,
  salesOrderId: null,
  productId: null,
  productName: null,
  unitTypeId: null,
  quantity: null,
  price: null,
  specificationValue: null,
  productVat: null,
  productTax: null,
  vatRowId: null,
  taxRowId: null,
});

const ensureMinRows = (rows: ISalesOrderDetailRow[], min = 10) => {
  const copy = rows ? JSON.parse(JSON.stringify(rows)) : [];
  while (copy.length < min) copy.push(makeEmptyDetailRow());
  return copy as ISalesOrderDetailRow[];
};

const ensureTrailingEmptyRow = (rows: ISalesOrderDetailRow[]) => {
  const copy = rows ? [...rows] : [];
  if (!copy.length) return [makeEmptyDetailRow()];
  const last = copy[copy.length - 1];
  if (last?.productId != null) copy.push(makeEmptyDetailRow());
  return copy;
};

const parseNumberSafe = (v: string): number | null => {
  const s = String(v ?? '').trim();
  if (!s) return null;

  const cleaned = s.replace(/[^\d.]/g, '');
  if (!cleaned) return null;

  const parts = cleaned.split('.');
  const normalized =
    parts.length <= 2 ? cleaned : `${parts[0]}.${parts.slice(1).join('')}`;

  const n = Number(normalized);
  if (!Number.isFinite(n)) return null;

  return n < 0 ? 0 : n;
};

const sanitizeDecimalInput = (v: string) => {
  const raw = String(v ?? '');
  const cleaned = raw.replace(/[^\d.]/g, '');
  const parts = cleaned.split('.');
  return parts.length <= 2 ? cleaned : `${parts[0]}.${parts.slice(1).join('')}`;
};

const clampPriceWithinLimits = (
  typedPrice: number,
  preferredPrice: number,
  increasePercent: number,
  decreasePercent: number
): { clampedPrice: number; hitUpper: boolean; hitLower: boolean } => {
  const upperLimit = preferredPrice + (preferredPrice * increasePercent) / 100;
  const lowerLimit = preferredPrice - (preferredPrice * decreasePercent) / 100;

  if (typedPrice > upperLimit) {
    return { clampedPrice: upperLimit, hitUpper: true, hitLower: false };
  }
  if (typedPrice < lowerLimit) {
    return { clampedPrice: lowerLimit, hitUpper: false, hitLower: true };
  }
  return { clampedPrice: typedPrice, hitUpper: false, hitLower: false };
};

const makeSignedLensValue = (raw?: string | null): ISignedLensValue => {
  const value = String(raw ?? '').trim();
  if (!value) return { sign: '-', value: '' };

  if (value.startsWith('-')) {
    return { sign: '-', value: sanitizeDecimalInput(value.slice(1)) };
  }

  if (value.startsWith('+')) {
    return { sign: '+', value: sanitizeDecimalInput(value.slice(1)) };
  }

  return { sign: '+', value: sanitizeDecimalInput(value) };
};

const makePositiveSignedLensValue = (
  raw?: string | null
): ISignedLensValue => ({
  sign: '+',
  value: sanitizeDecimalInput(
    String(raw ?? '')
      .trim()
      .replace(/^[+-]/, '')
  ),
});

const makeUnsignedLensValue = (raw?: string | null): ISignedLensValue => ({
  sign: '+',
  value: sanitizeDecimalInput(
    String(raw ?? '')
      .trim()
      .replace(/^[+-]/, '')
  ),
});

const serializeSignedLensValue = (signedValue: ISignedLensValue): string => {
  const normalized = sanitizeDecimalInput(
    String(signedValue?.value ?? '').trim()
  );
  if (!normalized) return '';

  if (Number(normalized) === 0) return '0';
  return signedValue.sign === '-' ? `-${normalized}` : normalized;
};

const serializeUnsignedLensValue = (signedValue: ISignedLensValue): string =>
  sanitizeDecimalInput(String(signedValue?.value ?? '').trim());

const getSignedInputDisplayValue = (signedValue: ISignedLensValue): string => {
  const normalized = sanitizeDecimalInput(
    String(signedValue?.value ?? '').trim()
  );

  if (!normalized) return '';
  return signedValue.sign === '-' ? `-${normalized}` : `+${normalized}`;
};

const getUnsignedInputDisplayValue = (signedValue: ISignedLensValue): string =>
  sanitizeDecimalInput(String(signedValue?.value ?? '').trim());

const makeDefaultSpectacleLensEyeState = (): ISpectacleLensEyeState => ({
  type: '',
  sph: { sign: '-', value: '' },
  sph1: { sign: '-', value: '' },
  sph2: { sign: '-', value: '' },
  cyl: { sign: '-', value: '' },
  cyl1: { sign: '-', value: '' },
  cyl2: { sign: '-', value: '' },
  axis: { sign: '-', value: '' },
  axis1: { sign: '-', value: '' },
  axis2: { sign: '-', value: '' },
  additional: { sign: '-', value: '' },
});

const parseKeyValueSpecification = (specificationValue?: string | null) => {
  const map: Record<string, string> = {};

  String(specificationValue ?? '')
    .split(',')
    .forEach((part) => {
      const segment = part.trim();
      if (!segment) return;

      const idx = segment.indexOf('#');
      if (idx < 0) return;

      const key = segment.slice(0, idx).trim();
      const value = segment.slice(idx + 1).trim();

      if (key) map[key] = value;
    });

  return map;
};

const parseSpectacleLensSpecification = (
  specificationValue?: string | null
): ISpectacleLensFormState => {
  const parsed = parseKeyValueSpecification(specificationValue);
  const right = makeDefaultSpectacleLensEyeState();
  const left = makeDefaultSpectacleLensEyeState();

  right.type = parsed['Type(R)'] ?? '';
  left.type = parsed['Type(L)'] ?? '';

  right.sph = makeSignedLensValue(parsed['SPH(R)']);
  right.sph1 = makeSignedLensValue(parsed['SPH1(R)']);
  right.sph2 = makeSignedLensValue(parsed['SPH2(R)']);

  right.cyl = makeSignedLensValue(parsed['CYL(R)']);
  right.cyl1 = makeSignedLensValue(parsed['CYL1(R)']);
  right.cyl2 = makeSignedLensValue(parsed['CYL2(R)']);

  right.axis = makeUnsignedLensValue(parsed['AXIS(R)']);
  right.axis1 = makeUnsignedLensValue(parsed['AXIS1(R)']);
  right.axis2 = makeUnsignedLensValue(parsed['AXIS2(R)']);

  right.additional = makePositiveSignedLensValue(
    parsed['Additional(R)'] ??
      parsed['Addition(R)'] ??
      parsed['Additional1(R)'] ??
      parsed['Additional2(R)']
  );

  left.sph = makeSignedLensValue(parsed['SPH(L)']);
  left.sph1 = makeSignedLensValue(parsed['SPH1(L)']);
  left.sph2 = makeSignedLensValue(parsed['SPH2(L)']);

  left.cyl = makeSignedLensValue(parsed['CYL(L)']);
  left.cyl1 = makeSignedLensValue(parsed['CYL1(L)']);
  left.cyl2 = makeSignedLensValue(parsed['CYL2(L)']);

  left.axis = makeUnsignedLensValue(parsed['AXIS(L)']);
  left.axis1 = makeUnsignedLensValue(parsed['AXIS1(L)']);
  left.axis2 = makeUnsignedLensValue(parsed['AXIS2(L)']);

  left.additional = makePositiveSignedLensValue(
    parsed['Additional(L)'] ??
      parsed['Addition(L)'] ??
      parsed['Additional1(L)'] ??
      parsed['Additional2(L)']
  );

  return {
    base: parsed.Base ?? '',
    ipd: parsed.IPD ?? '',
    size: parsed.Size ?? '',
    remarks: parsed.Remarks ?? '',
    focalType:
      parsed.FocalType === 'BiFocal' || parsed.FocalType === 'Progressive'
        ? parsed.FocalType
        : 'UniFocal',
    right,
    left,
  };
};

const serializeSpectacleLensSpecification = (
  state: ISpectacleLensFormState
): string => {
  const parts: string[] = [
    `Base#${String(state.base ?? '').trim()}`,
    `IPD#${String(state.ipd ?? '').trim()}`,
    `Size#${String(state.size ?? '').trim()}`,
    `Remarks#${String(state.remarks ?? '').trim()}`,
    `FocalType#${state.focalType}`,
  ];

  parts.push(`Type(R)#${state.right.type ?? ''}`);

  if (state.focalType === 'UniFocal') {
    parts.push(`SPH(R)#${serializeSignedLensValue(state.right.sph)}`);
    parts.push(`CYL(R)#${serializeSignedLensValue(state.right.cyl)}`);
    parts.push(`AXIS(R)#${serializeUnsignedLensValue(state.right.axis)}`);
    parts.push(
      `Additional(R)#${serializeSignedLensValue(state.right.additional)}`
    );
  } else {
    parts.push(`SPH1(R)#${serializeSignedLensValue(state.right.sph1)}`);
    parts.push(`SPH2(R)#${serializeSignedLensValue(state.right.sph2)}`);
    parts.push(`CYL1(R)#${serializeSignedLensValue(state.right.cyl1)}`);
    parts.push(`CYL2(R)#${serializeSignedLensValue(state.right.cyl2)}`);
    parts.push(`AXIS1(R)#${serializeUnsignedLensValue(state.right.axis1)}`);
    parts.push(`AXIS2(R)#${serializeUnsignedLensValue(state.right.axis2)}`);
    parts.push(
      `Additional(R)#${serializeSignedLensValue(state.right.additional)}`
    );
  }

  parts.push(`Type(L)#${state.left.type ?? ''}`);

  if (state.focalType === 'UniFocal') {
    parts.push(`SPH(L)#${serializeSignedLensValue(state.left.sph)}`);
    parts.push(`CYL(L)#${serializeSignedLensValue(state.left.cyl)}`);
    parts.push(`AXIS(L)#${serializeUnsignedLensValue(state.left.axis)}`);
    parts.push(
      `Additional(L)#${serializeSignedLensValue(state.left.additional)}`
    );
  } else {
    parts.push(`SPH1(L)#${serializeSignedLensValue(state.left.sph1)}`);
    parts.push(`SPH2(L)#${serializeSignedLensValue(state.left.sph2)}`);
    parts.push(`CYL1(L)#${serializeSignedLensValue(state.left.cyl1)}`);
    parts.push(`CYL2(L)#${serializeSignedLensValue(state.left.cyl2)}`);
    parts.push(`AXIS1(L)#${serializeUnsignedLensValue(state.left.axis1)}`);
    parts.push(`AXIS2(L)#${serializeUnsignedLensValue(state.left.axis2)}`);
    parts.push(
      `Additional(L)#${serializeSignedLensValue(state.left.additional)}`
    );
  }

  return parts.join(', ');
};

const SpectacleLensSpecificationForm = ({
  productName,
  initialValue,
  onSubmit,
  onClose,
  readOnly,
}: ISpectacleLensSpecificationFormProps) => {
  const [form, setForm] = useState<ISpectacleLensFormState>(
    parseSpectacleLensSpecification(initialValue)
  );

  useEffect(() => {
    setForm(parseSpectacleLensSpecification(initialValue));
  }, [initialValue]);

  const updateEyeType = (eye: EyeSide, value: string) => {
    setForm((prev) => ({
      ...prev,
      [eye]: {
        ...prev[eye],
        type: value,
      },
    }));
  };

  // const updateSignedFieldValue = (
  //   eye: EyeSide,
  //   fieldKey: keyof ISpectacleLensEyeState,
  //   value: string
  // ) => {
  //   setForm((prev) => {
  //     const nextEye: any = { ...prev[eye] };
  //     const current: ISignedLensValue = nextEye[fieldKey];

  //     const raw = String(value ?? '').trim();
  //     const nextSign = raw.startsWith('-')
  //       ? '-'
  //       : raw.startsWith('+')
  //         ? '+'
  //         : current.sign;

  //     nextEye[fieldKey] = {
  //       ...current,
  //       sign: nextSign,
  //       value: sanitizeDecimalInput(raw.replace(/^[+-]/, '')),
  //     };

  //     return {
  //       ...prev,
  //       [eye]: nextEye,
  //     };
  //   });
  // };

  const updateSignedFieldValue = (
    eye: EyeSide,
    fieldKey: keyof ISpectacleLensEyeState,
    value: string
  ) => {
    setForm((prev) => {
      const nextEye: any = { ...prev[eye] };
      const current: ISignedLensValue = nextEye[fieldKey];

      const raw = String(value ?? '').trim();
      const nextSign = raw.startsWith('-')
        ? '-'
        : raw.startsWith('+')
          ? '+'
          : current.sign;

      const nextValue = sanitizeDecimalInput(raw.replace(/^[+-]/, ''));

      nextEye[fieldKey] = {
        ...current,
        sign: nextSign,
        value: nextValue,
      };

      if (prev.focalType !== 'UniFocal') {
        if (fieldKey === 'cyl1') {
          nextEye.cyl2 = {
            ...nextEye.cyl2,
            sign: nextSign,
            value: nextValue,
          };
        }
      }

      return {
        ...prev,
        [eye]: nextEye,
      };
    });
  };

  const updatePositiveSignedFieldValue = (
    eye: EyeSide,
    fieldKey: keyof ISpectacleLensEyeState,
    value: string
  ) => {
    setForm((prev) => {
      const nextEye: any = { ...prev[eye] };
      const current: ISignedLensValue = nextEye[fieldKey];

      nextEye[fieldKey] = {
        ...current,
        sign: '+',
        value: sanitizeDecimalInput(
          String(value ?? '')
            .trim()
            .replace(/^[+-]/, '')
        ),
      };

      return {
        ...prev,
        [eye]: nextEye,
      };
    });
  };

  const updateUnsignedFieldValue = (
    eye: EyeSide,
    fieldKey: keyof ISpectacleLensEyeState,
    value: string,
    mirrorKey?: keyof ISpectacleLensEyeState
  ) => {
    setForm((prev) => {
      const nextEye: any = { ...prev[eye] };
      const current: ISignedLensValue = nextEye[fieldKey];

      const nextValue = {
        ...current,
        sign: '+',
        value: sanitizeDecimalInput(
          String(value ?? '')
            .trim()
            .replace(/^[+-]/, '')
        ),
      };

      nextEye[fieldKey] = nextValue;
      // ponytail: mirror AXIS1 -> AXIS2
      if (mirrorKey) nextEye[mirrorKey] = nextValue;

      return {
        ...prev,
        [eye]: nextEye,
      };
    });
  };

  // const toggleSignedFieldSign = (
  //   eye: EyeSide,
  //   fieldKey: keyof ISpectacleLensEyeState
  // ) => {
  //   setForm((prev) => {
  //     const nextEye: any = { ...prev[eye] };
  //     const current: ISignedLensValue = nextEye[fieldKey];

  //     nextEye[fieldKey] = {
  //       ...current,
  //       sign: current.sign === '-' ? '+' : '-',
  //     };

  //     return {
  //       ...prev,
  //       [eye]: nextEye,
  //     };
  //   });
  // };

  const toggleSignedFieldSign = (
    eye: EyeSide,
    fieldKey: keyof ISpectacleLensEyeState
  ) => {
    setForm((prev) => {
      const nextEye: any = { ...prev[eye] };
      const current: ISignedLensValue = nextEye[fieldKey];
      const nextSign = current.sign === '-' ? '+' : '-';

      nextEye[fieldKey] = {
        ...current,
        sign: nextSign,
      };

      if (prev.focalType !== 'UniFocal') {
        if (fieldKey === 'cyl1') {
          nextEye.cyl2 = {
            ...nextEye.cyl2,
            sign: nextSign,
          };
        }
      }

      return {
        ...prev,
        [eye]: nextEye,
      };
    });
  };

  const updateCommonField = (
    field: 'base' | 'ipd' | 'size' | 'remarks',
    value: string
  ) => {
    setForm((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  const renderSingleSignedField = (
    eye: EyeSide,
    label: string,
    fieldKey: keyof ISpectacleLensEyeState,
    placeholder: string
  ) => {
    const eyeState: any = form[eye];
    const fieldValue: ISignedLensValue = eyeState[fieldKey];

    return (
      <div className="mb-3">
        <div className="flex items-center gap-2 mb-1">
          <div className="text-[13px] font-semibold text-gray-700">{label}</div>
          <button
            type="button"
            className="min-w-[24px] h-[24px] px-2 rounded text-white text-xs font-bold shadow-sm"
            style={{ background: PRIMARY_BLUE }}
            onClick={() => toggleSignedFieldSign(eye, fieldKey)}
          >
            {fieldValue.sign}
          </button>
        </div>

        <TextField
          fullWidth
          value={getSignedInputDisplayValue(fieldValue)}
          onChange={(e) =>
            updateSignedFieldValue(eye, fieldKey, e.target.value)
          }
          placeholder={placeholder}
          variant="outlined"
          size="small"
          inputMode="decimal"
          InputProps={{
            style: { fontSize: 13 },
            sx: { borderRadius: '12px', backgroundColor: '#fff', height: 44 },
          }}
        />
      </div>
    );
  };

  const renderDoubleSignedField = (
    eye: EyeSide,
    firstLabel: string,
    secondLabel: string,
    firstKey: keyof ISpectacleLensEyeState,
    secondKey: keyof ISpectacleLensEyeState,
    firstPlaceholder: string,
    secondPlaceholder: string
  ) => {
    const eyeState: any = form[eye];
    const firstValue: ISignedLensValue = eyeState[firstKey];
    const secondValue: ISignedLensValue = eyeState[secondKey];

    return (
      <div className="mb-3">
        <div className="grid grid-cols-2 gap-3">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <div className="text-[13px] font-semibold text-gray-700">
                {firstLabel}
              </div>
              <button
                type="button"
                className="min-w-[24px] h-[24px] px-2 rounded text-white text-xs font-bold shadow-sm"
                style={{ background: PRIMARY_BLUE }}
                onClick={() => toggleSignedFieldSign(eye, firstKey)}
              >
                {firstValue.sign}
              </button>
            </div>

            <TextField
              fullWidth
              value={getSignedInputDisplayValue(firstValue)}
              onChange={(e) =>
                updateSignedFieldValue(eye, firstKey, e.target.value)
              }
              placeholder={firstPlaceholder}
              variant="outlined"
              size="small"
              inputMode="decimal"
              InputProps={{
                style: { fontSize: 13 },
                sx: {
                  borderRadius: '12px',
                  backgroundColor: '#fff',
                  height: 44,
                },
              }}
            />
          </div>

          <div>
            <div className="flex items-center gap-2 mb-1">
              <div className="text-[13px] font-semibold text-gray-700">
                {secondLabel}
              </div>
              <button
                type="button"
                className="min-w-[24px] h-[24px] px-2 rounded text-white text-xs font-bold shadow-sm"
                style={{ background: PRIMARY_BLUE }}
                onClick={() => toggleSignedFieldSign(eye, secondKey)}
              >
                {secondValue.sign}
              </button>
            </div>

            <TextField
              fullWidth
              value={getSignedInputDisplayValue(secondValue)}
              onChange={(e) =>
                updateSignedFieldValue(eye, secondKey, e.target.value)
              }
              placeholder={secondPlaceholder}
              variant="outlined"
              size="small"
              inputMode="decimal"
              InputProps={{
                style: { fontSize: 13 },
                sx: {
                  borderRadius: '12px',
                  backgroundColor: '#fff',
                  height: 44,
                },
              }}
            />
          </div>
        </div>
      </div>
    );
  };

  const renderSingleUnsignedField = (
    eye: EyeSide,
    label: string,
    fieldKey: keyof ISpectacleLensEyeState,
    placeholder: string
  ) => {
    const eyeState: any = form[eye];
    const fieldValue: ISignedLensValue = eyeState[fieldKey];

    return (
      <div className="mb-3">
        <div className="flex items-center gap-2 mb-1">
          <div className="text-[13px] font-semibold text-gray-700">{label}</div>
        </div>

        <TextField
          fullWidth
          value={getUnsignedInputDisplayValue(fieldValue)}
          onChange={(e) =>
            updateUnsignedFieldValue(eye, fieldKey, e.target.value)
          }
          placeholder={placeholder}
          variant="outlined"
          size="small"
          type="number"
          inputMode="decimal"
          InputProps={{
            style: { fontSize: 13 },
            sx: { borderRadius: '12px', backgroundColor: '#fff', height: 44 },
          }}
        />
      </div>
    );
  };

  const renderDoubleUnsignedField = (
    eye: EyeSide,
    firstLabel: string,
    secondLabel: string,
    firstKey: keyof ISpectacleLensEyeState,
    secondKey: keyof ISpectacleLensEyeState,
    firstPlaceholder: string,
    secondPlaceholder: string
  ) => {
    const eyeState: any = form[eye];
    const firstValue: ISignedLensValue = eyeState[firstKey];
    const secondValue: ISignedLensValue = eyeState[secondKey];

    return (
      <div className="mb-3">
        <div className="grid grid-cols-2 gap-3">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <div className="text-[13px] font-semibold text-gray-700">
                {firstLabel}
              </div>
            </div>

            <TextField
              fullWidth
              value={getUnsignedInputDisplayValue(firstValue)}
              onChange={(e) =>
                updateUnsignedFieldValue(
                  eye,
                  firstKey,
                  e.target.value,
                  secondKey
                )
              }
              placeholder={firstPlaceholder}
              variant="outlined"
              size="small"
              type="number"
              inputMode="decimal"
              InputProps={{
                style: { fontSize: 13 },
                sx: {
                  borderRadius: '12px',
                  backgroundColor: '#fff',
                  height: 44,
                },
              }}
            />
          </div>

          <div>
            <div className="flex items-center gap-2 mb-1">
              <div className="text-[13px] font-semibold text-gray-700">
                {secondLabel}
              </div>
            </div>

            <TextField
              fullWidth
              value={getUnsignedInputDisplayValue(secondValue)}
              onChange={(e) =>
                updateUnsignedFieldValue(eye, secondKey, e.target.value)
              }
              placeholder={secondPlaceholder}
              variant="outlined"
              size="small"
              type="number"
              inputMode="decimal"
              InputProps={{
                style: { fontSize: 13 },
                sx: {
                  borderRadius: '12px',
                  backgroundColor: '#fff',
                  height: 44,
                },
              }}
            />
          </div>
        </div>
      </div>
    );
  };

  const renderPositiveSignedField = (
    eye: EyeSide,
    label: string,
    fieldKey: keyof ISpectacleLensEyeState,
    placeholder: string
  ) => {
    const eyeState: any = form[eye];
    const fieldValue: ISignedLensValue = {
      ...eyeState[fieldKey],
      sign: '+',
    };

    return (
      <div className="mb-3">
        <div className="flex items-center gap-2 mb-1">
          <div className="text-[13px] font-semibold text-gray-700">{label}</div>
        </div>

        <TextField
          fullWidth
          value={getSignedInputDisplayValue(fieldValue)}
          onChange={(e) =>
            updatePositiveSignedFieldValue(eye, fieldKey, e.target.value)
          }
          placeholder={placeholder}
          variant="outlined"
          size="small"
          inputMode="decimal"
          InputProps={{
            style: { fontSize: 13 },
            sx: { borderRadius: '12px', backgroundColor: '#fff', height: 44 },
          }}
        />
      </div>
    );
  };

  const renderEyePanel = (eye: EyeSide, title: string) => {
    const eyeState = form[eye];

    return (
      <div
        className="rounded-2xl p-4 bg-white shadow-sm"
        style={{ border: `1px solid ${BLUE_BORDER}` }}
      >
        <div
          className="text-center text-lg font-semibold mb-3"
          style={{ color: PRIMARY_BLUE_DARK }}
        >
          {title}
        </div>

        <div
          className="mb-4"
          style={{ borderBottom: `1px solid ${BLUE_BORDER}` }}
        />

        <div className="mb-3">
          <TextField
            select
            fullWidth
            value={eyeState.type}
            onChange={(e) => updateEyeType(eye, e.target.value)}
            label="Type"
            variant="outlined"
            size="small"
            InputLabelProps={{ style: { fontSize: 14 } }}
            InputProps={{
              style: { fontSize: 13 },
              sx: { borderRadius: '12px', backgroundColor: '#fff', height: 44 },
            }}
          >
            <MenuItem value="">Select Type</MenuItem>
            {lensTypeOptions.map((item) => (
              <MenuItem key={item} value={item}>
                {item}
              </MenuItem>
            ))}
          </TextField>
        </div>

        {form.focalType === 'UniFocal' ? (
          <>
            {renderSingleSignedField(eye, 'SPH', 'sph', 'Enter SPH')}
            {renderSingleSignedField(eye, 'CYL', 'cyl', 'Enter CYL')}
            {renderSingleUnsignedField(eye, 'AXIS', 'axis', 'Enter AXIS')}
            {renderPositiveSignedField(
              eye,
              'Addition',
              'additional',
              'Enter Addition'
            )}
          </>
        ) : (
          <>
            {renderDoubleSignedField(
              eye,
              'SPH1',
              'CYL1',
              'sph1',
              'cyl1',
              'Enter SPH1',
              'Enter CYL1'
            )}
            {renderDoubleSignedField(
              eye,
              'Near',
              'CYL2',
              'sph2',
              'cyl2',
              'Enter Near',
              'Enter CYL2'
            )}
            {renderDoubleUnsignedField(
              eye,
              'AXIS1',
              'AXIS2',
              'axis1',
              'axis2',
              'Enter AXIS1',
              'Enter AXIS2'
            )}
            {renderPositiveSignedField(
              eye,
              'Addition',
              'additional',
              'Enter Addition'
            )}
          </>
        )}
      </div>
    );
  };

  // const onLocalSubmit = (e: React.FormEvent) => {
  //   e.preventDefault();
  //   onSubmit(serializeSpectacleLensSpecification(form));
  // };

  const onLocalSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (form.focalType === 'BiFocal' || form.focalType === 'Progressive') {
      const eyeHasData = (eye: ISpectacleLensEyeState) =>
        !!eye.type ||
        [eye.sph1, eye.cyl1, eye.sph2, eye.cyl2, eye.axis1, eye.axis2].some(
          (f) => !!f.value?.trim()
        );

      if (
        eyeHasData(form.right) &&
        !serializeSignedLensValue(form.right.additional)
      ) {
        toast.warning('Right Eye Addition is required.');
        return;
      }

      if (
        eyeHasData(form.left) &&
        !serializeSignedLensValue(form.left.additional)
      ) {
        toast.warning('Left Eye Addition is required.');
        return;
      }
    }

    onSubmit(serializeSpectacleLensSpecification(form));
  };

  return (
    <Box
      sx={{
        position: 'relative',
        width: { xs: '92vw', md: '900px' },
        maxHeight: 'calc(100vh - 96px)',
        overflowY: 'auto',
        backgroundColor: 'white',
        borderRadius: '18px',
        boxShadow: 24,
      }}
    >
      <div
        className="sticky top-0 z-10 flex items-center justify-between px-6 py-4 rounded-t-[18px]"
        style={{
          background: PRIMARY_GRADIENT,
          boxShadow: '0 2px 10px rgba(0,0,0,0.12)',
        }}
      >
        <div className="text-white text-lg font-semibold">
          Additional Information
        </div>

        <IconButton
          aria-label="close"
          onClick={onClose}
          sx={{ color: 'white' }}
        >
          <CloseIcon />
        </IconButton>
      </div>

      <form
        className="p-4 md:p-6"
        onSubmit={onLocalSubmit}
        style={{ backgroundColor: '#f8fbff' }}
      >
        {/* ponytail: fieldset disables every native input at once; the sx rule
            un-mutes them, since MUI greys via -webkit-text-fill-color */}
        <Box
          component="fieldset"
          disabled={readOnly}
          sx={{
            border: 0,
            p: 0,
            m: 0,
            minWidth: 0,
            ...(readOnly && {
              '& .Mui-disabled': {
                opacity: 1,
                color: '#1f2937',
                WebkitTextFillColor: '#1f2937',
              },
            }),
          }}
        >
          {!!productName && (
            <div className="text-sm text-gray-600 mb-4">{productName}</div>
          )}

          <div
            className="rounded-2xl bg-white px-4 py-5 mb-6 shadow-sm"
            style={{ border: `1px solid ${BLUE_BORDER}` }}
          >
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-5">
              <TextField
                fullWidth
                value={form.base}
                onChange={(e) => updateCommonField('base', e.target.value)}
                label="Base"
                variant="outlined"
                size="small"
                type="number"
                inputMode="decimal"
                InputLabelProps={{ style: { fontSize: 14 } }}
                InputProps={{
                  style: { fontSize: 13 },
                  sx: {
                    borderRadius: '12px',
                    backgroundColor: '#fff',
                    height: 44,
                  },
                }}
              />

              <TextField
                fullWidth
                value={form.ipd}
                onChange={(e) => updateCommonField('ipd', e.target.value)}
                label="IPD"
                variant="outlined"
                size="small"
                type="number"
                inputMode="decimal"
                InputLabelProps={{ style: { fontSize: 14 } }}
                InputProps={{
                  style: { fontSize: 13 },
                  sx: {
                    borderRadius: '12px',
                    backgroundColor: '#fff',
                    height: 44,
                  },
                }}
              />

              <TextField
                fullWidth
                value={form.size}
                onChange={(e) => updateCommonField('size', e.target.value)}
                label="Size"
                variant="outlined"
                size="small"
                type="number"
                inputMode="decimal"
                InputLabelProps={{ style: { fontSize: 14 } }}
                InputProps={{
                  style: { fontSize: 13 },
                  sx: {
                    borderRadius: '12px',
                    backgroundColor: '#fff',
                    height: 44,
                  },
                }}
              />

              <TextField
                fullWidth
                value={form.remarks}
                onChange={(e) => updateCommonField('remarks', e.target.value)}
                label="Remarks"
                variant="outlined"
                size="small"
                InputLabelProps={{ style: { fontSize: 14 } }}
                InputProps={{
                  style: { fontSize: 13 },
                  sx: {
                    borderRadius: '12px',
                    backgroundColor: '#fff',
                    height: 44,
                  },
                }}
              />
            </div>

            <div className="flex items-center justify-center gap-4 flex-wrap">
              <button
                type="button"
                className="min-w-[150px] h-[48px] rounded-xl border text-sm font-semibold transition-all duration-150"
                style={
                  form.focalType === 'UniFocal'
                    ? {
                        borderColor: PRIMARY_BLUE,
                        color: PRIMARY_BLUE_DARK,
                        backgroundColor: BLUE_BG_SOFT_STRONG,
                        boxShadow: '0 4px 12px rgba(0,0,255,0.12)',
                      }
                    : {
                        borderColor: '#d1d5db',
                        color: '#4b5563',
                        backgroundColor: '#fff',
                      }
                }
                onClick={() =>
                  setForm((prev) => ({ ...prev, focalType: 'UniFocal' }))
                }
              >
                <span className="inline-flex items-center gap-2">
                  <span
                    className="w-4 h-4 rounded-full border-2 inline-block"
                    style={{
                      borderColor:
                        form.focalType === 'UniFocal'
                          ? PRIMARY_BLUE
                          : '#9ca3af',
                    }}
                  />
                  Uni Focal
                </span>
              </button>

              <button
                type="button"
                className="min-w-[150px] h-[48px] rounded-xl border text-sm font-semibold transition-all duration-150"
                style={
                  form.focalType === 'BiFocal'
                    ? {
                        borderColor: PRIMARY_BLUE,
                        color: PRIMARY_BLUE_DARK,
                        backgroundColor: BLUE_BG_SOFT_STRONG,
                        boxShadow: '0 4px 12px rgba(0,0,255,0.12)',
                      }
                    : {
                        borderColor: '#d1d5db',
                        color: '#4b5563',
                        backgroundColor: '#fff',
                      }
                }
                onClick={() =>
                  setForm((prev) => ({ ...prev, focalType: 'BiFocal' }))
                }
              >
                <span className="inline-flex items-center gap-2">
                  <span
                    className="w-4 h-4 rounded-full border-2 inline-block"
                    style={{
                      borderColor:
                        form.focalType === 'BiFocal' ? PRIMARY_BLUE : '#9ca3af',
                    }}
                  />
                  Bi Focal
                </span>
              </button>

              <button
                type="button"
                className="min-w-[150px] h-[48px] rounded-xl border text-sm font-semibold transition-all duration-150"
                style={
                  form.focalType === 'Progressive'
                    ? {
                        borderColor: PRIMARY_BLUE,
                        color: PRIMARY_BLUE_DARK,
                        backgroundColor: BLUE_BG_SOFT_STRONG,
                        boxShadow: '0 4px 12px rgba(0,0,255,0.12)',
                      }
                    : {
                        borderColor: '#d1d5db',
                        color: '#4b5563',
                        backgroundColor: '#fff',
                      }
                }
                onClick={() =>
                  setForm((prev) => ({ ...prev, focalType: 'Progressive' }))
                }
              >
                <span className="inline-flex items-center gap-2">
                  <span
                    className="w-4 h-4 rounded-full border-2 inline-block"
                    style={{
                      borderColor:
                        form.focalType === 'Progressive'
                          ? PRIMARY_BLUE
                          : '#9ca3af',
                    }}
                  />
                  Progressive
                </span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {renderEyePanel('right', 'Right Eye (OD)')}
            {renderEyePanel('left', 'Left Eye (OS)')}
          </div>
        </Box>

        {!readOnly && (
          <div className="mt-6">
            <button
              type="submit"
              className="w-full inline-flex items-center justify-center gap-2 px-6 py-3 text-white font-medium text-sm rounded-xl shadow-md hover:shadow-lg transition-all duration-150"
              style={{ background: PRIMARY_GRADIENT }}
            >
              Submit
            </button>
          </div>
        )}
      </form>
    </Box>
  );
};

const SalesOrderTracking = ({
  salesOrderId,
  salesOrderNo,
  deliveryType,
  buyerIdProps,
  salesOrderApproved,
}: Props) => {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));

  const roundedFieldSx = useMemo(
    () => ({
      width: '100%',
      mt: 1,
      '& .MuiInputLabel-root': {
        fontSize: 14,
      },
      '& .MuiOutlinedInput-root': {
        fontSize: 13,
        borderRadius: '12px',
        backgroundColor: '#ffffff',
        height: '48px',
        minHeight: '48px',
      },
      '& .MuiInputBase-input': {
        boxSizing: 'border-box',
      },
    }),
    []
  );

  const [currentSalesOrderId, setCurrentSalesOrderId] = useState<string | null>(
    salesOrderId ?? null
  );
  const [currentSalesOrderNo, setCurrentSalesOrderNo] = useState<string>(
    salesOrderNo ?? ''
  );
  const latestSavedSalesOrderIdRef = useRef<string | null>(
    salesOrderId ?? null
  );
  const latestSavedSalesOrderNoRef = useRef<string>(salesOrderNo ?? '');

  const [productInfoMap, setProductInfoMap] = useState<
    Record<number, IProductInfoDto>
  >({});

  const buyerInfo = useMemo(() => {
    try {
      const jsonBuyerInfo = localStorage.getItem('buyerInfo');
      return jsonBuyerInfo ? JSON.parse(jsonBuyerInfo) : null;
    } catch (e) {
      console.log(e);
      return null;
    }
  }, []);

  const hasLoggedInBuyer = useMemo(
    () => Boolean(buyerInfo?.buyerId),
    [buyerInfo?.buyerId]
  );

  const isApproved = useMemo(
    () =>
      String(salesOrderApproved ?? '')
        .trim()
        .toUpperCase() === 'Y',
    [salesOrderApproved]
  );

  const isFeatureProjectInSalesOrderApp = useMemo(() => {
    const features = (buyerInfo?.brFeatureList ?? []) as Array<{
      featureName?: string;
      isAllowed?: boolean;
    }>;
    return Boolean(
      features.find((f) => f?.featureName === 'ProjectInSalesOrderApp')
        ?.isAllowed
    );
  }, [buyerInfo]);

  const isFeatureSalesWithoutPriceSetup = useMemo(() => {
    const features = (buyerInfo?.brFeatureList ?? []) as Array<{
      featureName?: string;
      isAllowed?: boolean;
    }>;
    return Boolean(
      features.find((f) => f?.featureName === 'SalesWithoutPriceSetup')
        ?.isAllowed
    );
  }, [buyerInfo]);

  const hasBuyerIdProps = useMemo(
    () =>
      buyerIdProps !== undefined &&
      buyerIdProps !== null &&
      String(buyerIdProps).trim() !== '',
    [buyerIdProps]
  );

  const loggedInBuyerOption = useMemo<IBuyerOption | null>(() => {
    if (!buyerInfo) return null;

    return {
      buyerId: Number(buyerInfo.buyerId) || 0,
      name: buyerInfo.buyerName ?? '',
      address: buyerInfo.buyerAddress ?? '',
      phone: buyerInfo.phoneNo ?? '',
      restLimit: Number(buyerInfo.buyerRestLimit) || 0,
    };
  }, [buyerInfo]);

  const { control, setValue, getValues } =
    useForm<ISalesOrderTrackingFormModel>({
      defaultValues: {
        salesOrderNo: currentSalesOrderNo,
        date: dayjs(),
        buyer: hasBuyerIdProps
          ? null
          : hasLoggedInBuyer
            ? loggedInBuyerOption
            : null,
        project: null,
        buyerAddress: hasBuyerIdProps
          ? ''
          : hasLoggedInBuyer
            ? getBuyerAddress(loggedInBuyerOption)
            : '',
        buyerPhone: hasBuyerIdProps
          ? ''
          : hasLoggedInBuyer
            ? getBuyerPhone(loggedInBuyerOption)
            : '',
        restLimit: 0,
        deliveryType: deliveryType === 'E' ? 'Express' : 'Normal',
        deliveryAddress: '',
        remarks: '',
        paymentMode: null,
        referenceNo: '',
      },
    });

  const watchedBuyer = useWatch({ control, name: 'buyer' });
  const watchedProject = useWatch({ control, name: 'project' });
  const watchedDate = useWatch({ control, name: 'date' }) as Dayjs | null;
  const watchedDeliveryType = useWatch({
    control,
    name: 'deliveryType',
  }) as string | null;

  const {
    control: rowModalControl,
    handleSubmit: handleRowModalSubmit,
    reset: resetRowModal,
    setValue: setRowModalValue,
    getValues: getRowModalValues,
  } = useForm<IRowModalFormModel>({
    defaultValues: {
      product: null,
      quantity: '',
      price: '',
    },
  });

  const [detailGrid, setDetailGrid] = useState<ISalesOrderDetailRow[]>(
    ensureMinRows([], 10)
  );

  const [deletedDetails, setDeletedDetails] = useState<
    IDeleteSalesOrderDetailCommand[]
  >([]);

  const [sortingGrid, setSortingGrid] = useState<MRT_SortingState>([]);
  const [isGridLoading, setIsGridLoading] = useState<boolean>(false);

  const [rowModalOpen, setRowModalOpen] = useState<boolean>(false);
  const [rowModalMode, setRowModalMode] = useState<RowModalMode>('add');
  const [editingRowIdx, setEditingRowIdx] = useState<number | null>(null);
  const [rowModalPriceLoading, setRowModalPriceLoading] =
    useState<boolean>(false);
  const [rowModalPriceLimits, setRowModalPriceLimits] = useState<{
    preferredPrice: number;
    increasePercent: number;
    decreasePercent: number;
  } | null>(null);
  const [rowModalNoPriceSetup, setRowModalNoPriceSetup] =
    useState<boolean>(false);

  const [mobileMenuAnchorEl, setMobileMenuAnchorEl] =
    useState<null | HTMLElement>(null);
  const [mobileMenuRowIdx, setMobileMenuRowIdx] = useState<number | null>(null);

  const [specificationModalOpen, setSpecificationModalOpen] =
    useState<boolean>(false);
  const [specificationModalRowIdx, setSpecificationModalRowIdx] = useState<
    number | null
  >(null);
  const [specificationModalComponentKey, setSpecificationModalComponentKey] =
    useState<ProductSpecificationComponentKey>(null);

  const openMobileMenu = (e: React.MouseEvent<HTMLElement>, idx: number) => {
    e.stopPropagation();
    setMobileMenuAnchorEl(e.currentTarget);
    setMobileMenuRowIdx(idx);
  };

  const closeMobileMenu = () => {
    setMobileMenuAnchorEl(null);
    setMobileMenuRowIdx(null);
  };

  const [
    triggerBuyerOptions,
    {
      data: buyerOptionsData,
      isFetching: buyerFetching,
      isError: buyerIsError,
      error: buyerError,
    },
  ] = useLazyGetBuyerOptionsQuery();

  const [
    triggerProjectOptions,
    {
      data: projectOptionsData,
      isFetching: projectFetching,
      isError: projectIsError,
      error: projectError,
    },
  ] = useLazyGetProjectByCompanyIdQuery();

  const [triggerPaymentModeOptions, { data: paymentModeOptionsData }] =
    useLazyGetPaymentModeOptionsQuery();

  const [
    triggerBuyerCurrentFinancialInfo,
    {
      isError: buyerCurrentFinancialInfoIsError,
      error: buyerCurrentFinancialInfoError,
    },
  ] = useLazyGetBuyerCurrentFinancialInfoQuery();

  const buyerAutocompleteOptions = useMemo<IBuyerOption[]>(() => {
    const base = buyerOptionsData ?? [];

    if (!loggedInBuyerOption?.buyerId) return base;

    const exists = base.some(
      (b: any) => Number(b?.buyerId) === Number(loggedInBuyerOption.buyerId)
    );

    return exists ? base : [loggedInBuyerOption, ...base];
  }, [buyerOptionsData, loggedInBuyerOption]);

  const generalProjectOption = useMemo<IProjectOption | null>(() => {
    return (
      (projectOptionsData ?? []).find(
        (p) =>
          String(p?.projectName ?? '')
            .trim()
            .toLowerCase() === 'general'
      ) ?? null
    );
  }, [projectOptionsData]);

  const buyerOptionFromProps = useMemo<IBuyerOption | null>(() => {
    if (!hasBuyerIdProps) return null;

    return (
      buyerAutocompleteOptions.find(
        (b: any) => Number(b?.buyerId) === Number(buyerIdProps)
      ) ?? null
    );
  }, [hasBuyerIdProps, buyerAutocompleteOptions, buyerIdProps]);

  const [
    triggerProductOptions,
    {
      data: productOptionsData,
      isFetching: productFetching,
      isError: productIsError,
      error: productError,
    },
  ] = useLazyGetProductOptionsQuery();

  const [
    triggerGetSalesOrderDetailTracking,
    {
      data: detailTrackingData,
      isFetching: detailTrackingFetching,
      isError: detailTrackingIsError,
      error: detailTrackingError,
      isSuccess: detailTrackingIsSuccess,
    },
  ] = useLazyGetSalesOrderDetailTrackingQuery();

  const [
    triggerGetProductInfo,
    {
      isFetching: productInfoFetching,
      isError: productInfoIsError,
      error: productInfoError,
    },
  ] = useLazyGetProductInfoQuery();

  const [triggerGetProductPrice] = useLazyGetProductPriceQuery();

  const [saveSalesOrder, { isLoading: saveLoading }] =
    useSaveSalesOrderMutation();

  const populateRestLimitFromCurrentFinancialInfo = useCallback(
    async (buyer: IBuyerOption) => {
      try {
        const response: any = await triggerBuyerCurrentFinancialInfo(
          {
            buyerId: Number(buyerInfo?.buyerId) || buyer?.buyerId || 0,
            // userId: !(Number(buyerInfo?.buyerId) || buyer?.buyerId)
            //   ? Number(buyerInfo?.userId)
            //   : 0,
            userId: 0,
          },
          true
        ).unwrap();

        setValue('restLimit', Number(response?.limitAvailable) || 0, {
          shouldDirty: false,
          shouldValidate: false,
        });
      } catch (e) {
        console.log(e);
        setValue('restLimit', 0, {
          shouldDirty: false,
          shouldValidate: false,
        });
      }
    },
    [
      triggerBuyerCurrentFinancialInfo,
      buyerInfo?.buyerId,
      buyerInfo?.userId,
      setValue,
    ]
  );

  useEffect(() => {
    setCurrentSalesOrderId(salesOrderId ?? null);
    setCurrentSalesOrderNo(salesOrderNo ?? '');
  }, [salesOrderId, salesOrderNo]);

  useEffect(() => {
    latestSavedSalesOrderIdRef.current = currentSalesOrderId ?? null;
  }, [currentSalesOrderId]);
  useEffect(() => {
    latestSavedSalesOrderNoRef.current = currentSalesOrderNo ?? '';
  }, [currentSalesOrderNo]);

  useEffect(() => {
    setValue('salesOrderNo', currentSalesOrderNo ?? '', {
      shouldDirty: false,
      shouldValidate: false,
    });
  }, [currentSalesOrderNo, setValue]);

  useEffect(() => {
    if (hasBuyerIdProps) {
      if (buyerOptionFromProps) {
        setValue('buyer', buyerOptionFromProps, {
          shouldDirty: false,
          shouldValidate: false,
        });

        setValue('buyerAddress', getBuyerAddress(buyerOptionFromProps), {
          shouldDirty: false,
          shouldValidate: false,
        });

        setValue('buyerPhone', getBuyerPhone(buyerOptionFromProps), {
          shouldDirty: false,
          shouldValidate: false,
        });

        setValue('restLimit', 0, {
          shouldDirty: false,
          shouldValidate: false,
        });

        void populateRestLimitFromCurrentFinancialInfo(buyerOptionFromProps);
      } else {
        setValue('restLimit', 0, {
          shouldDirty: false,
          shouldValidate: false,
        });
      }
    } else if (hasLoggedInBuyer && loggedInBuyerOption) {
      setValue('buyer', loggedInBuyerOption, {
        shouldDirty: false,
        shouldValidate: false,
      });

      setValue('buyerAddress', getBuyerAddress(loggedInBuyerOption), {
        shouldDirty: false,
        shouldValidate: false,
      });

      setValue('buyerPhone', getBuyerPhone(loggedInBuyerOption), {
        shouldDirty: false,
        shouldValidate: false,
      });

      setValue('restLimit', 0, {
        shouldDirty: false,
        shouldValidate: false,
      });

      void populateRestLimitFromCurrentFinancialInfo(loggedInBuyerOption);
    } else {
      setValue('buyer', null, {
        shouldDirty: false,
        shouldValidate: false,
      });

      setValue('buyerAddress', '', {
        shouldDirty: false,
        shouldValidate: false,
      });

      setValue('buyerPhone', '', {
        shouldDirty: false,
        shouldValidate: false,
      });

      setValue('restLimit', 0, {
        shouldDirty: false,
        shouldValidate: false,
      });
    }

    setValue('deliveryType', deliveryType === 'E' ? 'Express' : 'Normal', {
      shouldDirty: false,
      shouldValidate: false,
    });
  }, [
    hasBuyerIdProps,
    buyerOptionFromProps,
    hasLoggedInBuyer,
    loggedInBuyerOption,
    setValue,
    deliveryType,
    populateRestLimitFromCurrentFinancialInfo,
  ]);

  useEffect(() => {
    triggerBuyerOptions({ companyId: buyerInfo?.companyId }, true);
    triggerProductOptions({ companyId: buyerInfo?.companyId });
    triggerProjectOptions({ companyId: buyerInfo?.companyId });

    if (isFeatureProjectInSalesOrderApp) {
      triggerPaymentModeOptions({
        companyId: buyerInfo?.companyId,
        locationId: buyerInfo?.locationId,
        biznessEventName: 'OnlineSales',
      });
    }
  }, [
    triggerBuyerOptions,
    triggerProductOptions,
    triggerProjectOptions,
    triggerPaymentModeOptions,
    buyerInfo?.companyId,
    buyerInfo?.locationId,
    isFeatureProjectInSalesOrderApp,
  ]);

  useEffect(() => {
    if (!isFeatureProjectInSalesOrderApp) return;
    if (currentSalesOrderId) return;
    if (watchedProject?.projectId) return;
    if (!generalProjectOption) return;

    setValue('project', generalProjectOption, {
      shouldDirty: false,
      shouldValidate: false,
    });
  }, [
    isFeatureProjectInSalesOrderApp,
    currentSalesOrderId,
    watchedProject,
    generalProjectOption,
    setValue,
  ]);

  useEffect(() => {
    if (!currentSalesOrderId) {
      setDetailGrid(ensureMinRows([], 10));
      setDeletedDetails([]);
      return;
    }

    triggerGetSalesOrderDetailTracking({ salesOrderId: currentSalesOrderId });
  }, [currentSalesOrderId, triggerGetSalesOrderDetailTracking]);

  useEffect(() => {
    if (buyerIsError) {
      toast.error('Buyer options fetch failed, see console!');
      console.log(buyerError);
    }
    if (buyerCurrentFinancialInfoIsError) {
      toast.error('Buyer current financial info fetch failed, see console!');
      console.log(buyerCurrentFinancialInfoError);
    }
    if (productIsError) {
      toast.error('Product options fetch failed, see console!');
      console.log(productError);
    }
    if (projectIsError) {
      toast.error('Project options fetch failed, see console!');
      console.log(projectError);
    }
    if (detailTrackingIsError) {
      toast.error('Sales order detail tracking fetch failed, see console!');
      console.log(detailTrackingError);
    }
    if (productInfoIsError) {
      toast.error('Product info fetch failed, see console!');
      console.log(productInfoError);
    }
  }, [
    buyerIsError,
    buyerError,
    buyerCurrentFinancialInfoIsError,
    buyerCurrentFinancialInfoError,
    productIsError,
    productError,
    projectIsError,
    projectError,
    detailTrackingIsError,
    detailTrackingError,
    productInfoIsError,
    productInfoError,
  ]);

  const cacheProductInfo = useCallback((productInfo: IProductInfoDto) => {
    setProductInfoMap((prev) => ({
      ...prev,
      [productInfo.productId]: productInfo,
    }));
  }, []);

  const resolveProductInfo = useCallback(
    async (productId: number) => {
      if (productInfoMap[productId]) {
        return productInfoMap[productId];
      }

      const info = await triggerGetProductInfo({ productId }).unwrap();
      cacheProductInfo(info);
      return info;
    },
    [productInfoMap, triggerGetProductInfo, cacheProductInfo]
  );

  const getSpecificationComponentKeyFromText = useCallback(
    (specificationText?: string | null): ProductSpecificationComponentKey => {
      const specText = String(specificationText ?? '')
        .trim()
        .toLowerCase();

      if (specText === 'spectacles lens' || specText === 'spectacle lens') {
        return 'spectacles-lens';
      }

      return null;
    },
    []
  );

  const populateFromSalesOrderDetailTracking = useCallback(
    (response: IGetSalesOrderDetailTrackingDto) => {
      const header: any = response?.salesOrderHeader ?? {};
      const details = response?.salesOrderDetails ?? [];

      const buyerId = header?.buyerId ?? null;
      const buyerName = header?.buyerName ?? '';
      const buyerAddress = header?.buyerAddress ?? '';
      const buyerPhone = header?.buyerPhone ?? '';

      setCurrentSalesOrderId(header?.salesOrderId ?? currentSalesOrderId);
      setCurrentSalesOrderNo(header?.salesOrderNo ?? currentSalesOrderNo);

      setValue('salesOrderNo', header?.salesOrderNo ?? '', {
        shouldDirty: false,
        shouldValidate: false,
      });

      setValue('date', dayjs(header?.date), {
        shouldDirty: false,
        shouldValidate: false,
      });

      const buyerObj: IBuyerOption | null =
        hasBuyerIdProps && buyerOptionFromProps
          ? buyerOptionFromProps
          : buyerId != null
            ? ((buyerAutocompleteOptions ?? []).find(
                (b: any) => Number(b?.buyerId) === Number(buyerId)
              ) ?? {
                buyerId: Number(buyerId),
                name: buyerName || '',
                address: buyerAddress || '',
                phone: buyerPhone || '',
                restLimit: 0,
              })
            : null;

      setValue('buyer', buyerObj, {
        shouldDirty: false,
        shouldValidate: false,
      });

      setValue(
        'buyerAddress',
        getBuyerAddress(buyerObj) || buyerAddress || '',
        {
          shouldDirty: false,
          shouldValidate: false,
        }
      );

      setValue('buyerPhone', getBuyerPhone(buyerObj) || buyerPhone || '', {
        shouldDirty: false,
        shouldValidate: false,
      });

      setValue('restLimit', 0, {
        shouldDirty: false,
        shouldValidate: false,
      });

      if (buyerObj) {
        void populateRestLimitFromCurrentFinancialInfo(buyerObj);
      }

      const projectId = header?.projectId ?? null;
      const projectName = header?.projectName ?? '';

      const projectObj: IProjectOption | null =
        projectId != null
          ? ((projectOptionsData ?? []).find(
              (p) => Number(p?.projectId) === Number(projectId)
            ) ?? {
              projectId: Number(projectId),
              projectName: projectName || '',
              projectCode: '',
            })
          : null;

      setValue('project', projectObj, {
        shouldDirty: false,
        shouldValidate: false,
      });

      setValue(
        'deliveryType',
        header?.deliveryType === 'E' ? 'Express' : 'Normal',
        {
          shouldDirty: false,
          shouldValidate: false,
        }
      );

      setValue('deliveryAddress', header?.deliveryAddress ?? '', {
        shouldDirty: false,
        shouldValidate: false,
      });
      setValue('remarks', header?.remarks ?? '', {
        shouldDirty: false,
        shouldValidate: false,
      });

      setValue(
        'paymentMode',
        header?.paymentModeId != null
          ? ((paymentModeOptionsData ?? []).find(
              (p) => Number(p?.paymentModeId) === Number(header.paymentModeId)
            ) ?? {
              paymentModeId: Number(header.paymentModeId),
              paymentModeName: header?.paymentModeName ?? '',
            })
          : null,
        {
          shouldDirty: false,
          shouldValidate: false,
        }
      );

      setValue('referenceNo', header?.referenceNo ?? '', {
        shouldDirty: false,
        shouldValidate: false,
      });

      const mappedRows: ISalesOrderDetailRow[] = details.map((d) => ({
        salesOrderDetailId: d.salesOrderDetailId ?? null,
        salesOrderId: d.salesOrderId ?? null,
        productId: d.productId ?? null,
        productName: d.productName ?? null,
        unitTypeId: d.unitTypeId ?? null,
        quantity: d.quantity ?? null,
        price: d.price ?? null,
        specificationValue: d.specificationValue ?? null,
        productVat: d.vatAmount ?? null,
        productTax: d.taxAmount ?? null,
        vatRowId: d.vatRowId ?? null,
        taxRowId: d.taxRowId ?? null,

        // ponytail: flag-gated here, the single mapping point, so both the grid
        // blur clamp and the edit-modal clamp stay untouched
        preferredPrice: isFeatureSalesWithoutPriceSetup
          ? null
          : (d.preferredPrice ?? null),
        priceIncreasePercent: isFeatureSalesWithoutPriceSetup
          ? null
          : (d.priceIncreasePercent ?? null),
        priceDecreasePercent: isFeatureSalesWithoutPriceSetup
          ? null
          : (d.priceDecreasePercent ?? null),
        noPriceSetup: isFeatureSalesWithoutPriceSetup
          ? false
          : d.preferredPrice == null,
      }));

      const hydratedRows = ensureMinRows(
        ensureTrailingEmptyRow(mappedRows),
        10
      );
      setDetailGrid(hydratedRows);
      setDeletedDetails([]);
    },
    [
      hasBuyerIdProps,
      buyerOptionFromProps,
      buyerAutocompleteOptions,
      projectOptionsData,
      currentSalesOrderId,
      currentSalesOrderNo,
      setValue,
      populateRestLimitFromCurrentFinancialInfo,
      isFeatureSalesWithoutPriceSetup,
      paymentModeOptionsData,
    ]
  );

  useEffect(() => {
    if (detailTrackingFetching) {
      setIsGridLoading(true);
      return;
    }

    if (detailTrackingIsSuccess && detailTrackingData) {
      setIsGridLoading(false);

      const fetchedSalesOrderId = String(
        detailTrackingData?.salesOrderHeader?.salesOrderId ?? ''
      )
        .trim()
        .toLowerCase();
      const activeSalesOrderId = String(currentSalesOrderId ?? '')
        .trim()
        .toLowerCase();

      if (!activeSalesOrderId || fetchedSalesOrderId !== activeSalesOrderId) {
        return;
      }

      populateFromSalesOrderDetailTracking(detailTrackingData);
    }
  }, [
    detailTrackingFetching,
    detailTrackingIsSuccess,
    detailTrackingData,
    currentSalesOrderId,
    populateFromSalesOrderDetailTracking,
  ]);

  const applyProductInfoToRow = useCallback(
    (
      rowIndex: number,
      productOption: IProductOption,
      productInfo: IProductInfoDto,
      overrides?: Partial<ISalesOrderDetailRow>
    ) => {
      cacheProductInfo(productInfo);

      setDetailGrid((prev) => {
        const existing = prev[rowIndex] ?? makeEmptyDetailRow();
        const shouldResetSpecification =
          Number(existing.productId ?? 0) !== Number(productOption.productId);

        const nextRow: ISalesOrderDetailRow = {
          ...existing,
          productId: productOption.productId,
          productName: productInfo.productName ?? productOption.name,
          unitTypeId:
            (productInfo.unitTypeId as number | null | undefined) ??
            productOption.unitTypeId ??
            null,
          quantity:
            overrides?.quantity !== undefined
              ? (overrides.quantity ?? null)
              : existing.quantity,
          price:
            overrides?.price !== undefined
              ? (overrides.price ?? null)
              : shouldResetSpecification
                ? null
                : existing.price,
          preferredPrice:
            overrides?.preferredPrice !== undefined
              ? (overrides.preferredPrice ?? null)
              : shouldResetSpecification
                ? null
                : existing.preferredPrice,
          priceIncreasePercent:
            overrides?.priceIncreasePercent !== undefined
              ? (overrides.priceIncreasePercent ?? null)
              : shouldResetSpecification
                ? null
                : existing.priceIncreasePercent,
          priceDecreasePercent:
            overrides?.priceDecreasePercent !== undefined
              ? (overrides.priceDecreasePercent ?? null)
              : shouldResetSpecification
                ? null
                : existing.priceDecreasePercent,
          noPriceSetup:
            overrides?.noPriceSetup !== undefined
              ? (overrides.noPriceSetup ?? false)
              : shouldResetSpecification
                ? false
                : existing.noPriceSetup,
          productVat: productInfo.productVat ?? existing.productVat ?? null,
          productTax: productInfo.productTax ?? existing.productTax ?? null,
          vatRowId: productInfo.vatRowId ?? existing.vatRowId ?? null,
          taxRowId: productInfo.taxRowId ?? existing.taxRowId ?? null,
          specificationValue: shouldResetSpecification
            ? null
            : (existing.specificationValue ?? null),
        };

        const next = [...prev];
        next[rowIndex] = nextRow;
        return ensureMinRows(ensureTrailingEmptyRow(next), 10);
      });
    },
    [cacheProductInfo]
  );

  const fetchAndApplyProductInfo = useCallback(
    async (
      rowIndex: number,
      productOption: IProductOption,
      overrides?: Partial<ISalesOrderDetailRow>
    ) => {
      try {
        const productInfo = await resolveProductInfo(productOption.productId);
        applyProductInfoToRow(rowIndex, productOption, productInfo, overrides);
      } catch (e) {
        toast.error('Product info fetch failed, see console!');
        console.log(e);

        setDetailGrid((prev) => {
          const existing = prev[rowIndex] ?? makeEmptyDetailRow();
          const shouldResetSpecification =
            Number(existing.productId ?? 0) !== Number(productOption.productId);

          const nextRow: ISalesOrderDetailRow = {
            ...existing,
            productId: productOption.productId,
            productName: productOption.name,
            unitTypeId: productOption.unitTypeId ?? null,
            quantity:
              overrides?.quantity !== undefined
                ? (overrides.quantity ?? null)
                : existing.quantity,
            price:
              overrides?.price !== undefined
                ? (overrides.price ?? null)
                : existing.price,
            specificationValue: shouldResetSpecification
              ? null
              : (existing.specificationValue ?? null),
          };

          const next = [...prev];
          next[rowIndex] = nextRow;
          return ensureMinRows(ensureTrailingEmptyRow(next), 10);
        });
      }
    },
    [resolveProductInfo, applyProductInfoToRow]
  );

  const fetchAndApplyProductPrice = useCallback(
    async (
      rowIndex: number,
      productId: number,
      quantity: number,
      productName?: string | null
    ) => {
      try {
        const result = await triggerGetProductPrice({
          productId,
          quantity,
          companyId: Number(buyerInfo?.companyId) || 0,
        }).unwrap();

        const hasNoPriceSetup = result.price == null;

        setDetailGrid((prev) => {
          const next = [...prev];
          if (next[rowIndex]) {
            next[rowIndex] = hasNoPriceSetup
              ? {
                  ...next[rowIndex],
                  price: 0,
                  preferredPrice: null,
                  priceIncreasePercent: null,
                  priceDecreasePercent: null,
                  noPriceSetup: true,
                }
              : {
                  ...next[rowIndex],
                  price: Number(result.price),
                  preferredPrice: result.price,
                  priceIncreasePercent: result.increasePercent,
                  priceDecreasePercent: result.decreasePercent,
                  noPriceSetup: false,
                };
          }
          return next;
        });

        if (hasNoPriceSetup) {
          toast.warning(
            `Product '${productName ?? ''}' do not have any price setup!`
          );
        }
      } catch (e) {
        toast.error('Product price fetch failed, see console!');
        console.log(e);
      }
    },
    [triggerGetProductPrice, buyerInfo?.companyId]
  );

  const fetchAndApplyRowModalPrice = useCallback(async () => {
    if (isFeatureSalesWithoutPriceSetup) return;

    const product = getRowModalValues('product');
    if (!product?.productId) return;

    const quantity = Number(getRowModalValues('quantity')) || 0;

    setRowModalPriceLoading(true);
    try {
      const result = await triggerGetProductPrice({
        productId: Number(product.productId),
        quantity,
        companyId: Number(buyerInfo?.companyId) || 0,
      }).unwrap();

      const hasNoPriceSetup = result.price == null;

      setRowModalValue(
        'price',
        hasNoPriceSetup ? '0' : String(Number(result.price)),
        {
          shouldDirty: true,
          shouldValidate: false,
        }
      );

      setRowModalNoPriceSetup(hasNoPriceSetup);

      setRowModalPriceLimits(
        result.price != null &&
          result.increasePercent != null &&
          result.decreasePercent != null
          ? {
              preferredPrice: result.price,
              increasePercent: result.increasePercent,
              decreasePercent: result.decreasePercent,
            }
          : null
      );

      if (hasNoPriceSetup) {
        toast.warning(
          `Product '${product.name ?? ''}' do not have any price setup!`
        );
      }
    } catch (e) {
      toast.error('Product price fetch failed, see console!');
      console.log(e);
    } finally {
      setRowModalPriceLoading(false);
    }
  }, [
    getRowModalValues,
    triggerGetProductPrice,
    buyerInfo?.companyId,
    setRowModalValue,
    isFeatureSalesWithoutPriceSetup,
  ]);

  const handleRowModalProductChange = useCallback(
    (
      selected: IProductOption | null,
      onChange: (value: IProductOption | null) => void
    ) => {
      onChange(selected ?? null);

      setRowModalValue('price', '', {
        shouldDirty: true,
        shouldValidate: false,
      });
      setRowModalPriceLimits(null);
      setRowModalNoPriceSetup(false);
    },
    [setRowModalValue]
  );

  const checkAndAddEmptyRow = useCallback(
    (index: number) => {
      if (index === detailGrid.length - 1) {
        setDetailGrid([...detailGrid, makeEmptyDetailRow()]);
      } else {
        setDetailGrid([...detailGrid]);
      }
    },
    [detailGrid]
  );

  const handleDeleteRowByIndex = useCallback(
    (idx: number) => {
      const row = detailGrid[idx];
      if (!row) return;

      if (row.salesOrderDetailId) {
        deletedDetails.push({ salesOrderDetailId: row.salesOrderDetailId });
        setDeletedDetails([...deletedDetails]);
      }

      detailGrid.splice(idx, 1);
      const next = ensureMinRows(ensureTrailingEmptyRow([...detailGrid]), 10);
      setDetailGrid(next);
    },
    [detailGrid, deletedDetails]
  );

  const openAddModal = useCallback(() => {
    setRowModalMode('add');
    setEditingRowIdx(null);
    resetRowModal({ product: null, quantity: '', price: '' });
    setRowModalPriceLimits(null);
    setRowModalNoPriceSetup(false);
    setRowModalOpen(true);
  }, [resetRowModal]);

  const openEditModal = useCallback(
    (idx: number) => {
      const row = detailGrid[idx];
      if (!row?.productId) return;

      const resolvedProduct: IProductOption | null =
        (productOptionsData ?? []).find(
          (p) => p.productId === Number(row.productId)
        ) ??
        (row.productId != null
          ? {
              productId: Number(row.productId),
              name: row.productName || '',
              unitTypeId: row.unitTypeId || 0,
              productSpecification:
                productInfoMap[Number(row.productId)]?.productSpecification ??
                null,
            }
          : null);

      setRowModalMode('edit');
      setEditingRowIdx(idx);
      resetRowModal({
        product: resolvedProduct,
        quantity: row.quantity != null ? String(row.quantity) : '',
        price: row.price != null ? String(row.price) : '',
      });
      setRowModalPriceLimits(
        row.preferredPrice != null &&
          row.priceIncreasePercent != null &&
          row.priceDecreasePercent != null
          ? {
              preferredPrice: row.preferredPrice,
              increasePercent: row.priceIncreasePercent,
              decreasePercent: row.priceDecreasePercent,
            }
          : null
      );
      setRowModalNoPriceSetup(Boolean(row.noPriceSetup));
      setRowModalOpen(true);
    },
    [detailGrid, productOptionsData, resetRowModal, productInfoMap]
  );

  const openSpecificationModal = useCallback(
    async (idx: number) => {
      const row = detailGrid[idx];
      if (!row?.productId) return;

      try {
        const productInfo = await resolveProductInfo(Number(row.productId));
        const componentKey = getSpecificationComponentKeyFromText(
          productInfo?.productSpecification
        );

        if (!componentKey) {
          toast.info(
            'No additional info component configured for this product yet.'
          );
          return;
        }

        setSpecificationModalRowIdx(idx);
        setSpecificationModalComponentKey(componentKey);
        setSpecificationModalOpen(true);
      } catch (e) {
        toast.error('Product info fetch failed, see console!');
        console.log(e);
      }
    },
    [detailGrid, resolveProductInfo, getSpecificationComponentKeyFromText]
  );

  const closeSpecificationModal = useCallback(() => {
    setSpecificationModalOpen(false);
    setSpecificationModalRowIdx(null);
    setSpecificationModalComponentKey(null);
  }, []);

  const saveSpecificationValue = useCallback(
    (serializedValue: string) => {
      if (specificationModalRowIdx == null) return;

      detailGrid[specificationModalRowIdx].specificationValue = serializedValue;
      setDetailGrid([...detailGrid]);
      closeSpecificationModal();
    },
    [detailGrid, specificationModalRowIdx, closeSpecificationModal]
  );

  const onSubmitRowModal = useCallback(
    async (values: IRowModalFormModel) => {
      if (!values.product?.productId) {
        toast.warning('Product is required.');
        return;
      }

      const qty = parseNumberSafe(values.quantity);
      const price = parseNumberSafe(values.price);

      if (!qty || qty <= 0) {
        toast.warning('Quantity must be greater than 0.');
        return;
      }
      if (rowModalNoPriceSetup) {
        toast.warning(
          `Product '${values.product.name ?? ''}' do not have any price setup!`
        );
        return;
      }
      if (!price || price <= 0) {
        toast.warning('Price must be greater than 0.');
        return;
      }

      const priceOverrides = rowModalPriceLimits
        ? {
            preferredPrice: rowModalPriceLimits.preferredPrice,
            priceIncreasePercent: rowModalPriceLimits.increasePercent,
            priceDecreasePercent: rowModalPriceLimits.decreasePercent,
          }
        : {};

      if (rowModalMode === 'edit' && editingRowIdx != null) {
        await fetchAndApplyProductInfo(editingRowIdx, values.product, {
          quantity: qty,
          price,
          ...priceOverrides,
        });
      } else {
        const firstEmpty = detailGrid.findIndex((r) => r.productId == null);
        const insertIdx = firstEmpty >= 0 ? firstEmpty : detailGrid.length;

        await fetchAndApplyProductInfo(insertIdx, values.product, {
          quantity: qty,
          price,
          ...priceOverrides,
        });
      }

      setRowModalOpen(false);
    },
    [
      rowModalMode,
      editingRowIdx,
      detailGrid,
      fetchAndApplyProductInfo,
      rowModalPriceLimits,
      rowModalNoPriceSetup,
    ]
  );

  const onMobileMenuAdditionalInfo = () => {
    if (mobileMenuRowIdx == null) return;
    const idx = mobileMenuRowIdx;

    closeMobileMenu();
    void openSpecificationModal(idx);
  };

  const onMobileMenuEdit = () => {
    if (mobileMenuRowIdx == null) return;
    const idx = mobileMenuRowIdx;
    closeMobileMenu();
    openEditModal(idx);
  };

  const onMobileMenuDelete = async () => {
    if (mobileMenuRowIdx == null) return;
    const idx = mobileMenuRowIdx;

    closeMobileMenu();

    const result = await Swal.fire({
      title: 'Delete this item?',
      text: 'This action cannot be undone.',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Delete',
      cancelButtonText: 'Cancel',
      allowOutsideClick: false,
    });

    if (result.isConfirmed) {
      handleDeleteRowByIndex(idx);
    }
  };

  const handleClear = useCallback(() => {
    setCurrentSalesOrderId(null);
    setCurrentSalesOrderNo('');
    latestSavedSalesOrderIdRef.current = null;
    latestSavedSalesOrderNoRef.current = '';
    setProductInfoMap({});
    setDetailGrid(ensureMinRows([], 10));
    setDeletedDetails([]);
    setSortingGrid([]);
    setIsGridLoading(false);

    setRowModalOpen(false);
    setRowModalMode('add');
    setEditingRowIdx(null);
    resetRowModal({ product: null, quantity: '', price: '' });

    closeMobileMenu();
    closeSpecificationModal();

    setValue('salesOrderNo', '', {
      shouldDirty: false,
      shouldValidate: false,
    });

    setValue('date', dayjs(), {
      shouldDirty: false,
      shouldValidate: false,
    });

    const resetBuyer = hasBuyerIdProps
      ? buyerOptionFromProps
      : hasLoggedInBuyer
        ? loggedInBuyerOption
        : null;

    setValue('buyer', resetBuyer, {
      shouldDirty: false,
      shouldValidate: false,
    });

    setValue(
      'buyerAddress',
      hasBuyerIdProps
        ? getBuyerAddress(buyerOptionFromProps)
        : hasLoggedInBuyer
          ? getBuyerAddress(loggedInBuyerOption)
          : '',
      {
        shouldDirty: false,
        shouldValidate: false,
      }
    );

    setValue(
      'buyerPhone',
      hasBuyerIdProps
        ? getBuyerPhone(buyerOptionFromProps)
        : hasLoggedInBuyer
          ? getBuyerPhone(loggedInBuyerOption)
          : '',
      {
        shouldDirty: false,
        shouldValidate: false,
      }
    );

    setValue('restLimit', 0, {
      shouldDirty: false,
      shouldValidate: false,
    });

    if (resetBuyer) {
      void populateRestLimitFromCurrentFinancialInfo(resetBuyer);
    }

    setValue('deliveryType', deliveryType === 'E' ? 'Express' : 'Normal', {
      shouldDirty: false,
      shouldValidate: false,
    });

    setValue('deliveryAddress', '', {
      shouldDirty: false,
      shouldValidate: false,
    });

    setValue('remarks', '', {
      shouldDirty: false,
      shouldValidate: false,
    });

    setValue('paymentMode', null, {
      shouldDirty: false,
      shouldValidate: false,
    });

    setValue('referenceNo', '', {
      shouldDirty: false,
      shouldValidate: false,
    });
  }, [
    closeSpecificationModal,
    closeMobileMenu,
    deliveryType,
    hasBuyerIdProps,
    buyerOptionFromProps,
    hasLoggedInBuyer,
    loggedInBuyerOption,
    resetRowModal,
    setValue,
    populateRestLimitFromCurrentFinancialInfo,
  ]);

  // const handlePreview = useCallback(() => {
  //   const reportSalesOrderId =
  //     currentSalesOrderId || latestSavedSalesOrderIdRef.current;

  //   if (!reportSalesOrderId) {
  //     void Swal.fire({
  //       icon: 'warning',
  //       title: 'No Sales Order Id',
  //       text: 'No salesOrderId found to view report.',
  //       confirmButtonText: 'OK',
  //     });
  //     return;
  //   }

  //   const BR2_REPORT_URL = window.BR2_REPORT_URL;

  //   const reportUrl = `${BR2_REPORT_URL}/BRReports/ReportViewer.aspx?items=IndividualSalesOrderSpecification,(),${encodeURIComponent(
  //     reportSalesOrderId
  //   )}`;
  //   console.log("Report Link:");
  //   console.log(reportUrl);

  //   window.open(reportUrl, '_blank', 'noopener,noreferrer');
  // }, [currentSalesOrderId]);

  const handlePreview = useCallback(() => {
    const reportSalesOrderNo =
      currentSalesOrderNo || latestSavedSalesOrderNoRef.current;

    if (!reportSalesOrderNo) {
      void Swal.fire({
        icon: 'warning',
        title: 'No Sales Order No',
        text: 'No salesOrderNo found to view report.',
        confirmButtonText: 'OK',
      });
      return;
    }

    const BR2_REPORT_URL = window.BR2_REPORT_URL;

    const items = [
      'IndividualSalesOrderSpecification',
      '()',
      reportSalesOrderNo,
      buyerInfo?.userName || '',
      buyerInfo?.password || '',
      buyerInfo?.locationId || '',
      buyerInfo?.companyId || '',
      'Br24ToBr2Report',
    ]
      .map((item) => encodeURIComponent(String(item)))
      .join(',');

    const reportUrl = `${BR2_REPORT_URL}/BRReports/ReportViewer.aspx?items=${items}`;

    console.log('Report Link:');
    console.log(reportUrl);

    window.open(reportUrl, '_blank', 'noopener,noreferrer');
  }, [
    currentSalesOrderNo,
    buyerInfo?.userName,
    buyerInfo?.password,
    buyerInfo?.locationId,
    buyerInfo?.companyId,
  ]);

  const autoCompResStyles = useMemo(
    () => ({ popper: { maxWidth: 'fit-content', fontSize: '12px' } }),
    []
  );

  const PopperMy = useCallback(
    (propsPopper: any) => (
      <Popper {...propsPopper} style={autoCompResStyles.popper} />
    ),
    [autoCompResStyles.popper]
  );

  const rowVirtualizerInstanceRef =
    useRef<MRT_Virtualizer<HTMLDivElement, HTMLTableRowElement>>(null);

  useEffect(() => {
    try {
      rowVirtualizerInstanceRef.current?.scrollToIndex?.(0);
    } catch (e) {
      console.log(e);
    }
  }, [sortingGrid]);

  const totals = useMemo(() => {
    const valid = (detailGrid ?? []).filter((r) => r.productId != null);
    const totalQty = valid.reduce(
      (sum, r) => sum + (Number(r.quantity) || 0),
      0
    );
    const totalAmount = valid.reduce(
      (sum, r) => sum + (Number(r.quantity) || 0) * (Number(r.price) || 0),
      0
    );
    return { totalQty, totalAmount };
  }, [detailGrid]);

  const vatTaxSummary = useMemo(() => {
    const validRows = (detailGrid ?? []).filter((row) => row.productId != null);

    const totalVat = validRows.reduce(
      (sum, row) => sum + (Number(row.productVat) || 0),
      0
    );

    const totalTax = validRows.reduce(
      (sum, row) => sum + (Number(row.productTax) || 0),
      0
    );

    return {
      totalVat,
      totalTax,
    };
  }, [detailGrid]);

  const desktopColumns = useMemo<MRT_ColumnDef<ISalesOrderDetailRow>[]>(
    () => [
      {
        id: 'delete',
        header: '',
        size: 54,
        grow: false,
        muiTableHeadCellProps: { align: 'left' },
        Cell: ({ row }) => (
          <div className="w-full flex justify-center">
            <Tooltip
              className={row.original.productId ? 'visible' : 'invisible'}
              arrow
              placement="right"
              title="Delete"
            >
              <IconButton
                color="error"
                disabled={isApproved}
                onClick={() => {
                  if (row.original.salesOrderDetailId) {
                    deletedDetails.push({
                      salesOrderDetailId: row.original.salesOrderDetailId,
                    });
                    setDeletedDetails([...deletedDetails]);
                  }

                  detailGrid.splice(row.index, 1);
                  const next = ensureMinRows(
                    ensureTrailingEmptyRow([...detailGrid]),
                    10
                  );
                  setDetailGrid(next);
                }}
              >
                <Delete />
              </IconButton>
            </Tooltip>
          </div>
        ),
      },
      {
        accessorFn: (r) => r.productName ?? '',
        id: 'productName',
        header: 'Product',
        size: 220,
        minSize: 70,
        grow: true,
        Cell: ({ row }) => {
          const currentProduct: IProductOption | null =
            (productOptionsData ?? []).find(
              (p) => p.productId === Number(row.original.productId)
            ) ??
            (row.original.productId != null
              ? {
                  productId: Number(row.original.productId),
                  name: row.original.productName || '',
                  unitTypeId: row.original.unitTypeId || 0,
                  productSpecification:
                    productInfoMap[Number(row.original.productId)]
                      ?.productSpecification ?? null,
                }
              : null);

          return (
            <Autocomplete
              fullWidth
              forcePopupIcon={false}
              readOnly={isApproved}
              options={
                Array.from(
                  new Map(
                    (productOptionsData ?? []).map((p: any) => [p.productId, p])
                  ).values()
                ) as IProductOption[]
              }
              value={currentProduct}
              sx={{ width: '100%' }}
              onChange={(_e, selected: any) => {
                if (!selected || typeof selected === 'string') return;
                void fetchAndApplyProductInfo(row.index, selected);
              }}
              isOptionEqualToValue={(opt: any, val: any) =>
                opt.productId === (val?.productId ?? -1)
              }
              getOptionLabel={(opt: any) =>
                typeof opt === 'string' ? opt : (opt?.name ?? '')
              }
              renderInput={(params) => (
                <TextField
                  {...params}
                  fullWidth
                  size="small"
                  InputProps={{
                    ...params.InputProps,
                    style: { fontSize: 13 },
                    disableUnderline: true,
                  }}
                  variant="standard"
                />
              )}
            />
          );
        },
      },
      {
        accessorFn: (r) => r.quantity ?? '',
        id: 'quantity',
        header: 'Qty',
        size: 70,
        minSize: 100,
        Cell: ({ row }) => (
          <TextField
            type="text"
            inputMode="decimal"
            variant="standard"
            size="small"
            value={row.original.quantity ?? ''}
            disabled={!row.original.productId}
            onChange={(e) => {
              const nextValue = sanitizeDecimalInput(e.target.value);
              detailGrid[row.index].quantity =
                nextValue === '' ? null : (nextValue as any);
              setDetailGrid([...detailGrid]);
            }}
            onBlur={() => {
              if (row.original.productId && !isApproved) {
                checkAndAddEmptyRow(row.index);
                if (!isFeatureSalesWithoutPriceSetup) {
                  void fetchAndApplyProductPrice(
                    row.index,
                    Number(row.original.productId),
                    Number(row.original.quantity) || 0,
                    row.original.productName
                  );
                }
              }
            }}
            InputProps={{
              readOnly: isApproved,
              style: { fontSize: 13 },
              disableUnderline: true,
            }}
            sx={{ width: '100%' }}
          />
        ),
      },
      {
        accessorFn: (r) => r.price ?? '',
        id: 'price',
        header: 'Price',
        size: 90,
        minSize: 120,
        Cell: ({ row }) => (
          <TextField
            type="text"
            inputMode="decimal"
            variant="standard"
            size="small"
            value={row.original.price ?? ''}
            onChange={(e) => {
              const n = parseNumberSafe(e.target.value);
              detailGrid[row.index].price = n;
              setDetailGrid([...detailGrid]);
            }}
            onBlur={() => {
              if (!row.original.productId) return;
              checkAndAddEmptyRow(row.index);

              const {
                preferredPrice,
                priceIncreasePercent,
                priceDecreasePercent,
              } = row.original;
              const typedPrice = Number(row.original.price);

              if (
                preferredPrice != null &&
                priceIncreasePercent != null &&
                priceDecreasePercent != null &&
                !Number.isNaN(typedPrice)
              ) {
                const { clampedPrice, hitUpper, hitLower } =
                  clampPriceWithinLimits(
                    typedPrice,
                    preferredPrice,
                    priceIncreasePercent,
                    priceDecreasePercent
                  );

                if (hitUpper || hitLower) {
                  detailGrid[row.index].price = clampedPrice;
                  setDetailGrid([...detailGrid]);
                  toast.warning(
                    hitUpper
                      ? `Price cannot exceed the maximum allowed price of ${clampedPrice}. Price has been set to the maximum.`
                      : `Price cannot be less than the minimum allowed price of ${clampedPrice}. Price has been set to the minimum.`
                  );
                }
              }
            }}
            InputProps={{
              readOnly: hasLoggedInBuyer || isApproved,
              style: { fontSize: 13 },
              disableUnderline: true,
            }}
            sx={{ width: '100%' }}
          />
        ),
      },
      {
        id: 'additionalInfo',
        header: 'Additional Info',
        size: 140,
        minSize: 180,
        Cell: ({ row }) => {
          const hasProduct = !!row.original.productId;

          return (
            <div className="w-full flex justify-center">
              {hasProduct ? (
                <button
                  type="button"
                  className="inline-flex items-center gap-2 px-3 py-1.5 text-white font-medium text-xs rounded-lg shadow-sm transition-all duration-150"
                  style={{ background: PRIMARY_GRADIENT }}
                  onClick={() => {
                    void openSpecificationModal(row.index);
                  }}
                >
                  <InfoOutlinedIcon sx={{ fontSize: 16 }} />
                  {row.original.specificationValue ? 'Edit Info' : 'Add Info'}
                </button>
              ) : null}
            </div>
          );
        },
      },
    ],
    [
      productOptionsData,
      productInfoMap,
      detailGrid,
      deletedDetails,
      checkAndAddEmptyRow,
      openSpecificationModal,
      fetchAndApplyProductInfo,
      fetchAndApplyProductPrice,
      hasLoggedInBuyer,
      isApproved,
      isFeatureSalesWithoutPriceSetup,
    ]
  );

  type IMobileDisplayRow = ISalesOrderDetailRow & {
    __idx: number;
    amount: number;
  };

  const mobileRows = useMemo<IMobileDisplayRow[]>(() => {
    return (detailGrid ?? [])
      .map((r, idx) => ({
        ...r,
        __idx: idx,
        amount: (Number(r.quantity) || 0) * (Number(r.price) || 0),
      }))
      .filter((r) => r.productId != null);
  }, [detailGrid]);

  const mobileColumns = useMemo<MRT_ColumnDef<IMobileDisplayRow>[]>(
    () => [
      {
        id: 'actions',
        header: '',
        size: 52,
        grow: false,
        Cell: ({ row }) => {
          const idx = row.original.__idx;

          return (
            <div className="w-full flex justify-center">
              <Tooltip title="More actions" arrow placement="right">
                <IconButton
                  size="small"
                  onClick={(e) => openMobileMenu(e, idx)}
                  sx={{
                    border: `1px solid ${BLUE_BORDER}`,
                    backgroundColor: BLUE_BG_SOFT_STRONG,
                    borderRadius: '10px',
                  }}
                >
                  <MoreVertIcon sx={{ fontSize: 18, color: PRIMARY_BLUE }} />
                </IconButton>
              </Tooltip>
            </div>
          );
        },
      },
      {
        accessorFn: (r) => r.productName ?? '',
        id: 'productName',
        header: 'Product',
        size: 180,
        minSize: 180,
        grow: true,
        Cell: ({ row }) => (
          <div className="text-[13px] text-gray-800 whitespace-normal break-words leading-[1.25rem]">
            {row.original.productName ?? ''}
          </div>
        ),
      },
      {
        accessorFn: (r) => r.quantity ?? '',
        id: 'quantity',
        header: 'Qty',
        size: 90,
        minSize: 90,
        grow: false,
        Cell: ({ row }) => (
          <div className="text-[13px] text-gray-800">
            {row.original.quantity ?? ''}
          </div>
        ),
      },
      {
        accessorFn: (r) => r.price ?? '',
        id: 'price',
        header: 'Price',
        size: 150,
        minSize: 150,
        grow: false,
        Cell: ({ row }) => (
          <div className="text-[13px] text-gray-800">
            {row.original.price ?? ''}
          </div>
        ),
      },
      {
        accessorFn: (r) => r.amount ?? 0,
        id: 'amount',
        header: 'Amount',
        size: 150,
        minSize: 150,
        grow: false,
        Cell: ({ row }) => (
          <div className="text-[13px] font-semibold text-gray-900">
            {Number(row.original.amount || 0).toFixed(2)}
          </div>
        ),
      },
    ],
    []
  );

  const commonTableConfig = {
    positionToolbarAlertBanner: 'none' as const,
    muiSkeletonProps: { animation: 'pulse' as const, height: 30 },
    enableBottomToolbar: false,
    enableColumnResizing: true,
    enableGlobalFilterModes: true,
    enableFilterMatchHighlighting: false,
    enablePagination: false,
    enableRowNumbers: false,
    enableColumnPinning: true,
    enableStickyHeader: true,
    layoutMode: 'grid' as const,
    muiTablePaperProps: {
      elevation: 0,
      sx: {
        borderRadius: '16px',
        overflow: 'hidden',
        border: `1px solid ${BLUE_BORDER}`,
        boxShadow: '0 8px 24px rgba(28, 100, 242, 0.05)',
      },
    },
    muiTableBodyCellProps: {
      sx: {
        fontSize: '13px',
        color: '#1f2937',
        borderColor: BLUE_BORDER,
      },
    },
    muiTableHeadCellProps: {
      sx: {
        borderRight: `1px solid ${BLUE_BORDER}`,
        borderTop: `1px solid ${BLUE_BORDER}`,
        fontSize: '13px',
        whiteSpace: 'nowrap',
        backgroundColor: BLUE_BG_SOFT_STRONG,
        color: '#0f172a',
        fontWeight: '800',
      },
    },
    muiTopToolbarProps: {
      sx: {
        backgroundColor: BLUE_BG_SOFT,
        borderBottom: `1px solid ${BLUE_BORDER}`,
      },
    },
    muiTableContainerProps: {
      sx: {
        maxHeight: '420px',
        overflowX: 'auto',
      },
    },
    onSortingChange: setSortingGrid,
    rowVirtualizerInstanceRef,
    rowVirtualizerOptions: { overscan: 10 },
  };

  const desktopTable: MRT_TableInstance<ISalesOrderDetailRow> =
    useMaterialReactTable({
      columns: desktopColumns,
      data: detailGrid ?? [],
      state: { isLoading: isGridLoading, sorting: sortingGrid },
      enableRowVirtualization: true,
      renderToolbarInternalActions: ({ table: t }) => (
        <>
          <MRT_ToggleGlobalFilterButton table={t} />
          <MRT_ShowHideColumnsButton table={t} />
          <MRT_ToggleFullScreenButton table={t} />
          <MRT_ToggleFiltersButton table={t} />
        </>
      ),
      ...commonTableConfig,
    });

  const mobileTable = useMaterialReactTable({
    columns: mobileColumns,
    data: mobileRows,
    state: { isLoading: isGridLoading, sorting: sortingGrid },
    enableRowVirtualization: true,
    renderToolbarInternalActions: ({ table: t }) => (
      <>
        <MRT_ToggleGlobalFilterButton table={t} />
        <MRT_ShowHideColumnsButton table={t} />
        <MRT_ToggleFullScreenButton table={t} />
        <MRT_ToggleFiltersButton table={t} />

        <div className="mx-2">
          <button
            type="button"
            className="inline-flex items-center gap-2 px-3 py-1.5 text-white font-medium text-xs rounded-lg shadow-sm transition-all duration-150 disabled:opacity-60 disabled:cursor-not-allowed"
            style={{ background: PRIMARY_GRADIENT }}
            onClick={openAddModal}
            disabled={isApproved}
          >
            Add +
          </button>
        </div>
      </>
    ),
    ...commonTableConfig,
  });

  const onSave = async () => {
    if (isApproved) {
      toast.error('This sales order is already approved and cannot be edited');
      return;
    }

    if (!watchedBuyer?.buyerId) {
      toast.warning('Customer is required.');
      return;
    }

    if (isFeatureProjectInSalesOrderApp && !watchedProject?.projectId) {
      toast.warning('Project is required.');
      return;
    }

    if (
      isFeatureProjectInSalesOrderApp &&
      !getValues('paymentMode')?.paymentModeId
    ) {
      toast.warning('Payment Mode is required.');
      return;
    }

    const validRows = (detailGrid ?? []).filter((r) => r.productId != null);
    if (!validRows.length) {
      toast.warning('Please add at least 1 product.');
      return;
    }

    const invalidQtyRowIndex = (detailGrid ?? []).findIndex(
      (row) =>
        row.productId != null && (!row.quantity || Number(row.quantity) <= 0)
    );

    if (invalidQtyRowIndex !== -1) {
      toast.warning(`Quantity is missing in ${invalidQtyRowIndex + 1}No. row.`);
      return;
    }

    const noPriceSetupRow = validRows.find((r) => r.noPriceSetup);
    if (noPriceSetupRow) {
      toast.warning(
        `You cannot save with Product '${noPriceSetupRow.productName ?? ''}' because it has no price setup!`
      );
      return;
    }

    let sendingObj: ISalesOrderTrackingProcessCommandsVM = {};

    let createSalesOrder: ICreateSalesOrderCommand | null = null;
    let updateSalesOrder: IUpdateSalesOrderCommand | null = null;
    let createSalesOrderDelivery: ICreateSalesOrderDeliveryCommand | null =
      null;

    const createSalesOrderDetail: ICreateSalesOrderDetailCommand[] = [];
    const updateSalesOrderDetail: IUpdateSalesOrderDetailCommand[] = [];
    const updateSalesOrderDetailTax: IUpdateSalesOrderDetailTaxCommand[] = [];
    const createSalesOrderDetailTax: ICreateSalesOrderDetailTaxCommand[] = [];

    const trimOrNull = (s?: string | null) => (s?.trim() ? s.trim() : null);

    const projectIdToSend = isFeatureProjectInSalesOrderApp
      ? Number(watchedProject?.projectId) || null
      : Number(generalProjectOption?.projectId) || 0;

    const paymentModeIdToSend = isFeatureProjectInSalesOrderApp
      ? Number(getValues('paymentMode')?.paymentModeId) || null
      : null;

    const referenceNoToSend = isFeatureProjectInSalesOrderApp
      ? trimOrNull(getValues('referenceNo'))
      : null;

    if (!currentSalesOrderId) {
      createSalesOrder = {
        buyerId: Number(watchedBuyer?.buyerId) || null,
        remarks: trimOrNull(getValues('remarks')),
        userId: buyerInfo?.buyerId ? null : buyerInfo?.userId,
        employeeId: buyerInfo?.employeeId ? buyerInfo.employeeId : null,
        date: watchedDate ? watchedDate.toISOString() : dayjs().toISOString(),
        locationId:
          !buyerInfo?.buyerId && buyerInfo?.userId ? buyerInfo?.locationId : 0,
        projectId: projectIdToSend,
        paymentModeId: paymentModeIdToSend,
        referenceNo: referenceNoToSend,
        createSalesOrder_DeliveryCommand: {
          salesOrderId: null,
          deliveryType: watchedDeliveryType === 'Normal' ? 'N' : 'E',
          deliveryAddress: trimOrNull(getValues('deliveryAddress')),
        },
      };
    } else {
      updateSalesOrder = {
        salesOrderId: currentSalesOrderId,
        remarks: trimOrNull(getValues('remarks')),
        date: watchedDate ? watchedDate.toISOString() : dayjs().toISOString(),
        projectId: projectIdToSend,
        paymentModeId: paymentModeIdToSend,
        referenceNo: referenceNoToSend,
      };

      const salesOrderDeliveryId =
        detailTrackingData?.salesOrderHeader?.salesOrderDeliveryId;

      if (salesOrderDeliveryId) {
        updateSalesOrder.updateSalesOrder_DeliveryCommand = {
          salesOrderDeliveryId,
          deliveryType: watchedDeliveryType === 'Normal' ? 'N' : 'E',
          deliveryAddress: trimOrNull(getValues('deliveryAddress')),
        };
      } else {
        createSalesOrderDelivery = {
          salesOrderId: currentSalesOrderId,
          deliveryType: watchedDeliveryType === 'Normal' ? 'N' : 'E',
          deliveryAddress: trimOrNull(getValues('deliveryAddress')),
        };
      }
    }

    validRows.forEach((element) => {
      if (!element.salesOrderDetailId) {
        const objTemp: ICreateSalesOrderDetailCommand = {
          salesOrderId: currentSalesOrderId || null,
          productId: element.productId,
          quantity: Number(element.quantity) || null,
          price: element.price,
          unitTypeId: element.unitTypeId || 0,
          companyId: buyerInfo?.companyId || 0,
          locationId:
            !buyerInfo?.buyerId && buyerInfo?.userId
              ? buyerInfo?.locationId
              : 0,
          discount: 0,
          specificationValue: element.specificationValue,
          createSalesOrderDetail_TaxCommand: [],
          priceTakenBy: buyerInfo?.buyerId ? 'Online' : buyerInfo?.userName, // this column added newly in create and buyer login korle priceTakenBy static Online jaabe, has been instructed by saiful vai 13-04-2016
        };

        if (element.productTax) {
          const taxObj: ICreateSalesOrderDetailTaxCommand = {
            taxId: 2,
            taxAmount: element.productTax,
          };
          objTemp.createSalesOrderDetail_TaxCommand?.push(taxObj);
        }

        if (element.productVat) {
          const vatObj: ICreateSalesOrderDetailTaxCommand = {
            taxId: 1,
            taxAmount: element.productVat,
          };
          objTemp.createSalesOrderDetail_TaxCommand?.push(vatObj);
        }

        createSalesOrderDetail.push(objTemp);
      }

      if (element.salesOrderDetailId) {
        const objTemp: IUpdateSalesOrderDetailCommand = {
          salesOrderId: element.salesOrderId || currentSalesOrderId || '',
          salesOrderDetailId: element.salesOrderDetailId,
          productId: element.productId,
          quantity: Number(element.quantity) || null,
          price: element.price,
          unitTypeId: element.unitTypeId || 0,
          specificationValue: element.specificationValue,
        };

        updateSalesOrderDetail.push(objTemp);

        if (element.taxRowId) {
          const taxObj: IUpdateSalesOrderDetailTaxCommand = {
            salesOrderDetailTaxId: element.taxRowId,
            taxAmount: element.productTax || 0,
          };
          updateSalesOrderDetailTax.push(taxObj);
        } else if (!element.taxRowId && element.productTax) {
          const taxObj: ICreateSalesOrderDetailTaxCommand = {
            salesOrderDetailId: element.salesOrderDetailId,
            taxId: 2,
            taxAmount: element.productTax || 0,
          };
          createSalesOrderDetailTax.push(taxObj);
        }

        if (element.vatRowId) {
          const vatObj: IUpdateSalesOrderDetailTaxCommand = {
            salesOrderDetailTaxId: element.vatRowId,
            taxAmount: element.productVat || 0,
          };
          updateSalesOrderDetailTax.push(vatObj);
        } else if (!element.vatRowId && element.productVat) {
          const vatObj: ICreateSalesOrderDetailTaxCommand = {
            salesOrderDetailId: element.salesOrderDetailId,
            taxId: 1,
            taxAmount: element.productVat || 0,
          };
          createSalesOrderDetailTax.push(vatObj);
        }
      }
    });

    sendingObj = {
      createSalesOrderCommand: createSalesOrder,
      updateSalesOrderCommand: updateSalesOrder,
      createSalesOrder_DeliveryCommand: createSalesOrderDelivery,
      createSalesOrderDetailCommand: [...createSalesOrderDetail],
      updateSalesOrderDetailCommand: [...updateSalesOrderDetail],
      deleteSalesOrderDetailCommand: [...deletedDetails],
      updateSalesOrderDetail_TaxCommand: [...updateSalesOrderDetailTax],
      createSalesOrderDetail_TaxCommand: [...createSalesOrderDetailTax],
    };

    console.log('HAHA please dekh');
    console.log('sendingObj');
    console.log(sendingObj);

    try {
      const response = await saveSalesOrder(sendingObj).unwrap();

      console.log('response');

      console.log(response);

      if (response?.salesOrderId) {
        setCurrentSalesOrderId(response.salesOrderId);
        latestSavedSalesOrderIdRef.current = response.salesOrderId;
      }

      if (response?.salesOrderNo) {
        setCurrentSalesOrderNo(response.salesOrderNo);
        latestSavedSalesOrderNoRef.current = response.salesOrderNo;

        setValue('salesOrderNo', response.salesOrderNo, {
          shouldDirty: false,
          shouldValidate: false,
        });
      }

      if (response?.salesOrderNo) {
        await Swal.fire({
          icon: 'success',
          title: 'Saved Successfully',
          text: `Sales Order No is: ${response.salesOrderNo}`,
          confirmButtonText: 'OK',
        });
      }

      setDeletedDetails([]);

      if (response?.salesOrderId) {
        await triggerGetSalesOrderDetailTracking({
          salesOrderId: response.salesOrderId,
        }).unwrap();
      }

      // toast.success('Sales order saved successfully.');
    } catch (error: any) {
      const backendMessage =
        error?.data?.message ??
        error?.data?.Message ??
        error?.error ??
        'Save failed, see console!';

      toast.error(
        Array.isArray(backendMessage)
          ? backendMessage.join(', ')
          : String(backendMessage)
      );
      console.log('saveSalesOrder error:', error);
    }
  };

  const isHydrating =
    buyerFetching ||
    productFetching ||
    projectFetching ||
    detailTrackingFetching;
  const isBusy = isHydrating || saveLoading || productInfoFetching;

  const currentSpecificationRow =
    specificationModalRowIdx != null
      ? detailGrid[specificationModalRowIdx]
      : null;

  const reportSalesOrderNo =
    currentSalesOrderNo || latestSavedSalesOrderNoRef.current;

  return (
    <div className="mt-16 md:mt-2">
      <div className="flex justify-center">
        <div className="block w-full px-1 md:px-2">
          <div
            className="block rounded-2xl bg-white dark:bg-secondary-dark-bg text-center overflow-hidden"
            style={{
              boxShadow: '0 12px 34px rgba(28, 100, 242, 0.07)',
              border: `1px solid ${BLUE_BORDER}`,
            }}
          >
            <div
              className="py-4 text-white text-xl font-semibold text-start px-6"
              style={{ background: PRIMARY_GRADIENT }}
            >
              Sales Order Tracking
            </div>

            <div
              className="px-4 md:px-6 pb-6 text-start grid grid-cols-1 gap-y-5 mt-5"
              style={{ backgroundColor: '#f8fbff' }}
            >
              <div
                className="rounded-2xl bg-white p-4 md:p-5 shadow-sm"
                style={{ border: `1px solid ${BLUE_BORDER}` }}
              >
                <div className="mb-4">
                  <div
                    className="inline-flex items-center rounded-xl px-4 py-2 text-sm font-semibold text-white shadow-sm"
                    style={{ background: PRIMARY_GRADIENT }}
                  >
                    Customer Information
                  </div>
                </div>

                {isFeatureProjectInSalesOrderApp && (
                  <div className="grid grid-cols-1 gap-3 md:gap-4 mb-3">
                    <Controller
                      name="project"
                      control={control}
                      rules={{ required: '*Required' as any }}
                      render={({
                        field: { onChange, value, onBlur, ref },
                        fieldState: { error },
                      }) => (
                        <Autocomplete
                          fullWidth
                          readOnly={isApproved}
                          disableClearable={isApproved}
                          forcePopupIcon={!isApproved}
                          options={projectOptionsData ?? []}
                          value={value || null}
                          onChange={(_e, selected: any) => {
                            onChange(selected ?? null);
                          }}
                          onBlur={onBlur}
                          isOptionEqualToValue={(opt: any, val: any) =>
                            Number(opt?.projectId) === Number(val?.projectId)
                          }
                          getOptionLabel={(opt: any) =>
                            String(opt?.projectName ?? '')
                          }
                          sx={roundedFieldSx}
                          noOptionsText="No options"
                          renderInput={(params) => (
                            <TextField
                              {...params}
                              fullWidth
                              size="small"
                              label="Project"
                              variant="outlined"
                              error={!!error}
                              helperText={error ? (error.message as any) : null}
                              InputLabelProps={{
                                ...params.InputLabelProps,
                                style: { fontSize: 14 },
                              }}
                              InputProps={{
                                ...params.InputProps,
                                style: { fontSize: 13 },
                                sx: {
                                  borderRadius: '12px',
                                  backgroundColor: '#fff',
                                  height: '48px',
                                },
                              }}
                              inputRef={ref}
                            />
                          )}
                        />
                      )}
                    />
                  </div>
                )}

                <div className="grid grid-cols-2 gap-3 md:gap-4">
                  <Controller
                    name="buyer"
                    control={control}
                    rules={{ required: '*Required' as any }}
                    render={({
                      field: { onChange, value, onBlur, ref },
                      fieldState: { error },
                    }) => (
                      <Autocomplete
                        fullWidth
                        forcePopupIcon={!hasLoggedInBuyer && !isApproved}
                        options={buyerAutocompleteOptions}
                        value={value || null}
                        readOnly={hasLoggedInBuyer || isApproved}
                        disableClearable={hasLoggedInBuyer || isApproved}
                        open={
                          hasLoggedInBuyer || isApproved ? false : undefined
                        }
                        onChange={(_e, selected: any) => {
                          onChange(selected ?? null);

                          setValue('buyerAddress', getBuyerAddress(selected), {
                            shouldDirty: false,
                          });

                          setValue('buyerPhone', getBuyerPhone(selected), {
                            shouldDirty: false,
                          });

                          if (selected) {
                            void populateRestLimitFromCurrentFinancialInfo(
                              selected
                            );
                          } else {
                            setValue('restLimit', 0, {
                              shouldDirty: false,
                              shouldValidate: false,
                            });
                          }
                        }}
                        onBlur={onBlur}
                        isOptionEqualToValue={(opt: any, val: any) =>
                          Number(opt?.buyerId) === Number(val?.buyerId)
                        }
                        getOptionLabel={(opt: any) => getBuyerDisplayName(opt)}
                        sx={roundedFieldSx}
                        noOptionsText="No options"
                        renderInput={(params) => (
                          <TextField
                            {...params}
                            fullWidth
                            size="small"
                            label="Customer"
                            variant="outlined"
                            error={!!error}
                            helperText={error ? (error.message as any) : null}
                            InputLabelProps={{
                              ...params.InputLabelProps,
                              style: { fontSize: 14 },
                            }}
                            InputProps={{
                              ...params.InputProps,
                              readOnly: hasLoggedInBuyer || isApproved,
                              style: { fontSize: 13 },
                              sx: {
                                borderRadius: '12px',
                                backgroundColor: '#fff',
                                height: '48px',
                              },
                            }}
                            inputRef={ref}
                          />
                        )}
                      />
                    )}
                  />

                  <Controller
                    name="buyerAddress"
                    control={control}
                    render={({ field }) => (
                      <TextField
                        {...field}
                        label="Address"
                        variant="outlined"
                        size="small"
                        sx={roundedFieldSx}
                        InputLabelProps={{ style: { fontSize: 14 } }}
                        InputProps={{
                          style: { fontSize: 13 },
                          readOnly: true,
                          sx: {
                            borderRadius: '12px',
                            backgroundColor: '#fff',
                            height: '48px',
                          },
                        }}
                      />
                    )}
                  />

                  <Controller
                    name="buyerPhone"
                    control={control}
                    render={({ field }) => (
                      <TextField
                        {...field}
                        label="Phone No"
                        variant="outlined"
                        size="small"
                        sx={roundedFieldSx}
                        InputLabelProps={{ style: { fontSize: 14 } }}
                        InputProps={{
                          style: { fontSize: 13 },
                          readOnly: true,
                          sx: {
                            borderRadius: '12px',
                            backgroundColor: '#fff',
                            height: '48px',
                          },
                        }}
                      />
                    )}
                  />

                  <Controller
                    name="restLimit"
                    control={control}
                    render={({ field }) => (
                      <TextField
                        {...field}
                        label="Rest Limit"
                        variant="outlined"
                        size="small"
                        type="number"
                        sx={roundedFieldSx}
                        InputLabelProps={{ style: { fontSize: 14 } }}
                        InputProps={{
                          readOnly: true,
                          style: { fontSize: 13 },
                          sx: {
                            borderRadius: '12px',
                            backgroundColor: '#fff',
                            height: '48px',
                          },
                        }}
                      />
                    )}
                  />

                  <Controller
                    name="date"
                    control={control}
                    rules={{ required: '*Required' as any }}
                    render={({
                      field: { onChange, value },
                      fieldState: { error },
                    }) => (
                      <LocalizationProvider dateAdapter={AdapterDayjs}>
                        <DatePicker
                          label="Date"
                          readOnly={isApproved}
                          inputFormat="DD/MM/YYYY"
                          value={value}
                          onChange={(newValue) => onChange(newValue)}
                          renderInput={(params) => (
                            <TextField
                              {...params}
                              fullWidth
                              size="small"
                              sx={roundedFieldSx}
                              InputProps={{
                                ...params.InputProps,
                                style: { fontSize: 13 },
                                sx: {
                                  borderRadius: '12px',
                                  backgroundColor: '#fff',
                                  height: '48px',
                                },
                              }}
                              InputLabelProps={{
                                ...params.InputLabelProps,
                                style: { fontSize: 14 },
                              }}
                              variant="outlined"
                              error={!!error}
                              helperText={error ? (error.message as any) : null}
                            />
                          )}
                        />
                      </LocalizationProvider>
                    )}
                  />

                  <Controller
                    name="deliveryType"
                    control={control}
                    render={({ field: { value, onChange, onBlur, ref } }) => (
                      <Autocomplete
                        fullWidth
                        readOnly={isApproved}
                        forcePopupIcon={!isApproved}
                        options={deliveryTypeOptions}
                        value={value ?? 'Normal'}
                        onChange={(_e, selected) =>
                          onChange(selected ?? 'Normal')
                        }
                        onBlur={onBlur}
                        sx={roundedFieldSx}
                        renderInput={(params) => (
                          <TextField
                            {...params}
                            fullWidth
                            size="small"
                            label="Delivery Type"
                            variant="outlined"
                            InputLabelProps={{
                              ...params.InputLabelProps,
                              style: { fontSize: 14 },
                            }}
                            InputProps={{
                              ...params.InputProps,
                              style: { fontSize: 13 },
                              sx: {
                                borderRadius: '12px',
                                backgroundColor: '#fff',
                                height: '48px',
                              },
                            }}
                            inputRef={ref}
                          />
                        )}
                      />
                    )}
                  />

                  <Controller
                    name="deliveryAddress"
                    control={control}
                    render={({ field }) => (
                      <TextField
                        {...field}
                        label="Delivery Address"
                        variant="outlined"
                        size="small"
                        sx={roundedFieldSx}
                        InputLabelProps={{ style: { fontSize: 14 } }}
                        InputProps={{
                          readOnly: isApproved,
                          style: { fontSize: 13 },
                          sx: {
                            borderRadius: '12px',
                            backgroundColor: '#fff',
                            height: '48px',
                          },
                        }}
                      />
                    )}
                  />

                  <Controller
                    name="remarks"
                    control={control}
                    render={({ field }) => (
                      <TextField
                        {...field}
                        label="Remarks"
                        variant="outlined"
                        size="small"
                        sx={roundedFieldSx}
                        InputLabelProps={{ style: { fontSize: 14 } }}
                        InputProps={{
                          readOnly: isApproved,
                          style: { fontSize: 13 },
                          sx: {
                            borderRadius: '12px',
                            backgroundColor: '#fff',
                            height: '48px',
                          },
                        }}
                      />
                    )}
                  />

                  {isFeatureProjectInSalesOrderApp && (
                    <>
                      <Controller
                        name="paymentMode"
                        control={control}
                        rules={{ required: '*Required' as any }}
                        render={({
                          field: { onChange, value, onBlur, ref },
                          fieldState: { error },
                        }) => (
                          <Autocomplete
                            fullWidth
                            readOnly={isApproved}
                            disableClearable={isApproved}
                            forcePopupIcon={!isApproved}
                            options={
                              (paymentModeOptionsData ??
                                []) as IPaymentModeComboBox[]
                            }
                            value={value || null}
                            onChange={(_e, selected: any) => {
                              onChange(selected ?? null);
                            }}
                            onBlur={onBlur}
                            isOptionEqualToValue={(opt: any, val: any) =>
                              Number(opt?.paymentModeId) ===
                              Number(val?.paymentModeId)
                            }
                            getOptionLabel={(opt: any) =>
                              String(opt?.paymentModeName ?? '')
                            }
                            sx={roundedFieldSx}
                            noOptionsText="No options"
                            renderInput={(params) => (
                              <TextField
                                {...params}
                                fullWidth
                                size="small"
                                label="Payment Mode"
                                variant="outlined"
                                error={!!error}
                                helperText={
                                  error ? (error.message as any) : null
                                }
                                InputLabelProps={{
                                  ...params.InputLabelProps,
                                  style: { fontSize: 14 },
                                }}
                                InputProps={{
                                  ...params.InputProps,
                                  style: { fontSize: 13 },
                                  sx: {
                                    borderRadius: '12px',
                                    backgroundColor: '#fff',
                                    height: '48px',
                                  },
                                }}
                                inputRef={ref}
                              />
                            )}
                          />
                        )}
                      />

                      <Controller
                        name="referenceNo"
                        control={control}
                        render={({ field }) => (
                          <TextField
                            {...field}
                            label="Reference No"
                            variant="outlined"
                            size="small"
                            sx={roundedFieldSx}
                            InputLabelProps={{ style: { fontSize: 14 } }}
                            InputProps={{
                              readOnly: isApproved,
                              style: { fontSize: 13 },
                              sx: {
                                borderRadius: '12px',
                                backgroundColor: '#fff',
                                height: '48px',
                              },
                            }}
                          />
                        )}
                      />
                    </>
                  )}
                </div>
              </div>

              <div
                className="rounded-2xl bg-white p-4 md:p-5 shadow-sm"
                style={{ border: `1px solid ${BLUE_BORDER}` }}
              >
                <div className="mb-4">
                  <div
                    className="inline-flex items-center rounded-xl px-4 py-2 text-sm font-semibold text-white shadow-sm"
                    style={{ background: PRIMARY_GRADIENT }}
                  >
                    Product Information
                  </div>
                </div>

                <div
                  className="w-full rounded-2xl overflow-hidden bg-white"
                  style={{ border: `1px solid ${BLUE_BORDER}` }}
                >
                  <div className="modifiedEditTable">
                    {isMobile ? (
                      <MaterialReactTable table={mobileTable} />
                    ) : (
                      <MaterialReactTable table={desktopTable} />
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3 mt-4">
                  <div
                    className="rounded-2xl px-4 py-3"
                    style={{
                      border: `1px solid ${BLUE_BORDER}`,
                      backgroundColor: BLUE_BG_SOFT_STRONG,
                    }}
                  >
                    <div
                      className="text-xs font-medium mb-1"
                      style={{ color: BLUE_TEXT_SOFT }}
                    >
                      Total Qty
                    </div>
                    <div className="text-lg font-bold text-gray-900">
                      {totals.totalQty}
                    </div>
                  </div>

                  <div
                    className="rounded-2xl px-4 py-3 text-right"
                    style={{
                      border: `1px solid ${BLUE_BORDER}`,
                      backgroundColor: BLUE_BG_SOFT_STRONG,
                    }}
                  >
                    <div
                      className="text-xs font-medium mb-1"
                      style={{ color: BLUE_TEXT_SOFT }}
                    >
                      Total Amount
                    </div>
                    <div className="text-lg font-bold text-gray-900">
                      {Number(totals.totalAmount || 0).toFixed(2)}
                    </div>
                  </div>
                </div>

                <div className="mt-4 grid grid-cols-2 gap-3">
                  <div
                    className="rounded-2xl bg-white p-3 shadow-sm"
                    style={{ border: `1px solid ${BLUE_BORDER}` }}
                  >
                    <TextField
                      label="Total VAT"
                      variant="outlined"
                      size="small"
                      value={Number(vatTaxSummary.totalVat || 0).toFixed(2)}
                      InputLabelProps={{ style: { fontSize: 14 } }}
                      InputProps={{
                        readOnly: true,
                        style: { fontSize: 13 },
                        sx: {
                          borderRadius: '12px',
                          backgroundColor: '#fff',
                          height: '48px',
                        },
                      }}
                      sx={roundedFieldSx}
                    />
                  </div>

                  <div
                    className="rounded-2xl bg-white p-3 shadow-sm"
                    style={{ border: `1px solid ${BLUE_BORDER}` }}
                  >
                    <TextField
                      label="Total Tax"
                      variant="outlined"
                      size="small"
                      value={Number(vatTaxSummary.totalTax || 0).toFixed(2)}
                      InputLabelProps={{ style: { fontSize: 14 } }}
                      InputProps={{
                        readOnly: true,
                        style: { fontSize: 13 },
                        sx: {
                          borderRadius: '12px',
                          backgroundColor: '#fff',
                          height: '48px',
                        },
                      }}
                      sx={roundedFieldSx}
                    />
                  </div>
                </div>
              </div>
            </div>

            <div
              className="py-4 px-4 md:px-6 border-t bg-white"
              style={{ borderColor: BLUE_BORDER }}
            >
              <div className="grid grid-cols-3 gap-3 md:flex md:justify-start">
                <button
                  type="button"
                  className="inline-flex items-center justify-center gap-2 px-6 py-3 text-white font-semibold text-xs uppercase rounded-xl shadow-md hover:shadow-lg transition-all duration-150 disabled:opacity-60 disabled:cursor-not-allowed"
                  style={{ background: PRIMARY_GRADIENT }}
                  onClick={onSave}
                  disabled={isBusy}
                >
                  {saveLoading && <CircularProgress size={16} thickness={5} />}
                  {saveLoading ? 'Saving…' : 'Save'}
                </button>

                {reportSalesOrderNo ? (
                  <button
                    type="button"
                    className="inline-flex items-center justify-center gap-2 px-6 py-3 text-white font-semibold text-xs uppercase rounded-xl shadow-md transition-all duration-150 disabled:opacity-60 disabled:cursor-not-allowed"
                    style={{ backgroundColor: '#64748b' }}
                    onClick={handlePreview}
                    disabled={isBusy}
                  >
                    Preview
                  </button>
                ) : null}

                <button
                  type="button"
                  className="inline-flex items-center justify-center gap-2 px-6 py-3 text-white font-semibold text-xs uppercase rounded-xl shadow-md transition-all duration-150 disabled:opacity-60 disabled:cursor-not-allowed"
                  style={{ backgroundColor: '#64748b' }}
                  onClick={handleClear}
                  disabled={isBusy || isApproved}
                >
                  Clear
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      <Menu
        anchorEl={mobileMenuAnchorEl}
        open={Boolean(mobileMenuAnchorEl)}
        onClose={closeMobileMenu}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        transformOrigin={{ vertical: 'top', horizontal: 'right' }}
      >
        {mobileMenuRowIdx != null &&
        detailGrid[mobileMenuRowIdx]?.productId != null ? (
          <MenuItem onClick={onMobileMenuAdditionalInfo}>
            <ListItemIcon>
              <InfoOutlinedIcon fontSize="small" />
            </ListItemIcon>
            <ListItemText primary="Additional Info" />
          </MenuItem>
        ) : null}

        {!isApproved && (
          <MenuItem onClick={onMobileMenuEdit}>
            <ListItemIcon>
              <EditIcon fontSize="small" />
            </ListItemIcon>
            <ListItemText primary="Edit" />
          </MenuItem>
        )}

        {!isApproved && (
          <MenuItem onClick={onMobileMenuDelete}>
            <ListItemIcon>
              <Delete fontSize="small" />
            </ListItemIcon>
            <ListItemText primary="Delete" />
          </MenuItem>
        )}
      </Menu>

      <Modal
        open={rowModalOpen}
        onClose={() => setRowModalOpen(false)}
        aria-labelledby="sales-order-row-modal"
        style={{
          display: 'flex',
          margin: 0,
          padding: 0,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Box
          sx={{
            position: 'relative',
            width: { xs: '92vw', md: '520px' },
            backgroundColor: 'white',
            borderRadius: '18px',
            boxShadow: 24,
            overflow: 'hidden',
          }}
        >
          <div
            className="px-5 py-4 text-white text-base font-semibold"
            style={{ background: PRIMARY_GRADIENT }}
          >
            {rowModalMode === 'add' ? 'Add Product' : 'Edit Product'}
          </div>

          <IconButton
            aria-label="close"
            onClick={() => setRowModalOpen(false)}
            sx={{ position: 'absolute', top: 8, right: 8, color: 'white' }}
          >
            <CloseIcon />
          </IconButton>

          <form
            onSubmit={handleRowModalSubmit(onSubmitRowModal)}
            className="grid grid-cols-1 gap-3 p-5"
          >
            <Controller
              name="product"
              control={rowModalControl}
              render={({ field: { value, onChange } }) => (
                <Autocomplete
                  fullWidth
                  forcePopupIcon={false}
                  options={productOptionsData ?? []}
                  value={value}
                  onChange={(_e, selected: any) =>
                    void handleRowModalProductChange(selected ?? null, onChange)
                  }
                  isOptionEqualToValue={(opt, val) =>
                    opt.productId === val?.productId
                  }
                  renderInput={(params) => (
                    <TextField
                      {...params}
                      fullWidth
                      size="small"
                      label="Product"
                      variant="outlined"
                      InputLabelProps={{
                        ...params.InputLabelProps,
                        style: { fontSize: 14 },
                      }}
                      InputProps={{
                        ...params.InputProps,
                        style: { fontSize: 13 },
                        sx: {
                          borderRadius: '12px',
                          backgroundColor: '#fff',
                          height: '48px',
                        },
                      }}
                      sx={{ width: '100%' }}
                    />
                  )}
                  getOptionLabel={(opt) => (opt ? opt.name : '')}
                />
              )}
            />

            <Controller
              name="quantity"
              control={rowModalControl}
              render={({ field }) => (
                <TextField
                  {...field}
                  onBlur={() => {
                    field.onBlur();
                    void fetchAndApplyRowModalPrice();
                  }}
                  label="Quantity"
                  variant="outlined"
                  size="small"
                  inputMode="decimal"
                  sx={{ width: '100%' }}
                  InputLabelProps={{ style: { fontSize: 14 } }}
                  InputProps={{
                    style: { fontSize: 13 },
                    sx: {
                      borderRadius: '12px',
                      backgroundColor: '#fff',
                      height: '48px',
                    },
                  }}
                />
              )}
            />

            <Controller
              name="price"
              control={rowModalControl}
              render={({ field }) => (
                <TextField
                  {...field}
                  onBlur={(e) => {
                    field.onBlur();

                    if (!rowModalPriceLimits) return;

                    const typedPrice = Number(e.target.value);
                    if (Number.isNaN(typedPrice)) return;

                    const { clampedPrice, hitUpper, hitLower } =
                      clampPriceWithinLimits(
                        typedPrice,
                        rowModalPriceLimits.preferredPrice,
                        rowModalPriceLimits.increasePercent,
                        rowModalPriceLimits.decreasePercent
                      );

                    if (hitUpper || hitLower) {
                      setRowModalValue('price', String(clampedPrice), {
                        shouldDirty: true,
                        shouldValidate: false,
                      });
                      toast.warning(
                        hitUpper
                          ? `Price cannot exceed the maximum allowed price of ${clampedPrice}. Price has been set to the maximum.`
                          : `Price cannot be less than the minimum allowed price of ${clampedPrice}. Price has been set to the minimum.`
                      );
                    }
                  }}
                  label="Price"
                  variant="outlined"
                  size="small"
                  inputMode="decimal"
                  sx={{ width: '100%' }}
                  InputLabelProps={{ style: { fontSize: 14 } }}
                  InputProps={{
                    readOnly: hasLoggedInBuyer,
                    style: { fontSize: 13 },
                    sx: {
                      borderRadius: '12px',
                      backgroundColor: '#fff',
                      height: '48px',
                    },
                  }}
                />
              )}
            />

            <div className="grid grid-cols-2 gap-3 mt-2">
              <button
                type="submit"
                disabled={rowModalPriceLoading}
                className="inline-flex items-center justify-center gap-2 px-4 py-3 text-white font-semibold text-xs uppercase rounded-xl shadow-md hover:shadow-lg transition-all duration-150 disabled:opacity-60 disabled:cursor-not-allowed"
                style={{ background: PRIMARY_GRADIENT }}
              >
                {rowModalPriceLoading ? (
                  <>
                    <CircularProgress size={14} color="inherit" />
                    Please wait
                  </>
                ) : (
                  'Save'
                )}
              </button>
              <button
                type="button"
                className="inline-flex items-center justify-center gap-2 px-4 py-3 text-white font-semibold text-xs uppercase rounded-xl shadow-md hover:shadow-lg transition-all duration-150"
                style={{ backgroundColor: '#64748b' }}
                onClick={() => setRowModalOpen(false)}
              >
                Cancel
              </button>
            </div>
          </form>
        </Box>
      </Modal>

      <Modal
        open={specificationModalOpen}
        onClose={closeSpecificationModal}
        aria-labelledby="sales-order-specification-modal"
        style={{
          display: 'flex',
          margin: 0,
          padding: '72px 0 24px',
          alignItems: 'flex-start',
          justifyContent: 'center',
          overflowY: 'auto',
        }}
      >
        <>
          {specificationModalComponentKey === 'spectacles-lens' ? (
            <SpectacleLensSpecificationForm
              productName={currentSpecificationRow?.productName}
              initialValue={currentSpecificationRow?.specificationValue ?? null}
              onSubmit={saveSpecificationValue}
              onClose={closeSpecificationModal}
              readOnly={isApproved}
            />
          ) : (
            <Box
              sx={{
                width: { xs: '92vw', md: '520px' },
                maxHeight: 'calc(100vh - 96px)',
                overflowY: 'auto',
                backgroundColor: 'white',
                borderRadius: '18px',
                boxShadow: 24,
                overflow: 'hidden',
              }}
            >
              <div
                className="px-5 py-4 text-white text-base font-semibold"
                style={{ background: PRIMARY_GRADIENT }}
              >
                Additional Information
              </div>

              <div className="p-5">
                <div className="text-sm text-gray-600 mb-4">
                  No component configured for this product yet.
                </div>

                <div className="flex justify-end">
                  <button
                    type="button"
                    className="inline-flex items-center gap-2 px-4 py-2 text-white font-medium text-xs uppercase rounded-xl shadow-md hover:shadow-lg transition-all duration-150"
                    style={{ backgroundColor: '#64748b' }}
                    onClick={closeSpecificationModal}
                  >
                    Close
                  </button>
                </div>
              </div>
            </Box>
          )}
        </>
      </Modal>

      <Backdrop
        open={isBusy}
        sx={{ color: '#fff', zIndex: (t) => t.zIndex.modal + 1 }}
      >
        <CircularProgress color="inherit" />
        <Box sx={{ ml: 2 }}>
          {isHydrating
            ? 'Loading…'
            : productInfoFetching
              ? 'Loading product info…'
              : saveLoading
                ? 'Saving…'
                : ''}
        </Box>
      </Backdrop>
    </div>
  );
};

export default SalesOrderTracking;
