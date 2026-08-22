import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react';
import dayjs from 'dayjs';
import {
  IBuyerOption,
  IGetProductPriceResponse,
  IGetSalesOrderDetailTrackingDto,
  IProductInfoDto,
  IProductOption,
  IProjectOption,
} from '../../domain/interfaces/SalesOrderTrackingInterface';
import { ISalesOrderTrackingProcessCommandsVM } from '../../domain/interfaces/SalesOrderInterface';
import { IPaymentModeComboBox } from '../../domain/interfaces/PaymentModeInterface';

const API_BASE_URL = window.API_BASE_URL;

// ---- Sales Order Summary/List ----
export interface IGetSalesOrderTrackingDto {
  salesOrderId: string;
  salesOrderNo: string;
  salesOrderApproved: string | null;
  buyerId: number;
  buyerName: string;
  buyerPhone: string;
  salesOrderDate: string;
  orderQuantity: number;
  totalAmount: number;
  salesOrderDeliveryId: string | null;
  deliveryType: string | null;
}

export interface IGetSalesOrderTrackingQueryArg {
  fromDate: Date | string;
  toDate: Date | string;
  buyerId: number;
  status: 'P' | 'D';
  salesPersonId?: number | null;
}

// ---- Buyer combo api raw response ----
export interface IBuyerApiOption {
  buyerId: number;
  buyerName: string;
  phoneNo: string;
  address: string;
  restLimit: number;
}

export interface IGetBuyerOptionsQueryArg {
  companyId: number;
}

// ---- Buyer current financial info ----
export interface IGetBuyerCurrentFinancialInfoQueryArg {
  buyerId: number;
  userId: number;
}

export interface IBuyerCurrentFinancialInfoApiResponse {
  limitAvailable: number;
}

// ---- Product combo api raw response ----
export interface IProductComboOption {
  productId: number;
  productName: string;
  unitTypeId: number;
}

export interface IGetProductByCompanyProductGroupIdArg {
  companyId?: number | null;
  productGroupId?: number | null;
  brandId?: number | null;
}

// ---- Save api raw response ----
export interface ISaveSalesOrderApiResponse {
  salesOrderId: string;
  salesOrderNo: string;
}

// ---- Save api mapped response for frontend ----
export interface ISaveSalesOrderResponse {
  salesOrderId: string;
  salesOrderNo: string;
}

const buildProductByCompanyProductGroupIdUrl = ({
  companyId,
  productGroupId,
  brandId,
}: IGetProductByCompanyProductGroupIdArg) => {
  const params = new URLSearchParams();

  if (companyId != null && Number(companyId) !== 0) {
    params.append('companyId', String(companyId));
  }

  if (productGroupId != null && Number(productGroupId) !== 0) {
    params.append('groupId', String(productGroupId));
  }

  if (brandId != null && Number(brandId) !== 0) {
    params.append('brandId', String(brandId));
  }

  const queryString = params.toString();

  return queryString
    ? `Product/getProductByCompanyProductGroupId?${queryString}`
    : `Product/getProductByCompanyProductGroupId`;
};

export const salesOrderTrackingApi = createApi({
  reducerPath: 'salesOrderTrackingApi',
  baseQuery: fetchBaseQuery({
    baseUrl: `${API_BASE_URL}/`,
  }),
  tagTypes: ['SalesOrderTracking'],
  endpoints: (builder) => ({
    getBuyerOptions: builder.query<IBuyerOption[], IGetBuyerOptionsQueryArg>({
      query: ({ companyId }) => ({
        url: `Buyer/getBuyerByCompanyLocationId`,
        method: 'GET',
        params: {
          companyId,
        },
      }),
      transformResponse: (response: IBuyerApiOption[]): IBuyerOption[] =>
        (response ?? []).map((item) => ({
          buyerId: Number(item.buyerId) || 0,
          name: item.buyerName ?? '',
          address: item.address ?? '',
          phone: item.phoneNo ?? '',
          restLimit: Number(item.restLimit) || 0,
        })),
    }),

    getProjectByCompanyId: builder.query<
      IProjectOption[],
      { companyId: number }
    >({
      query: ({ companyId }) => ({
        url: `project/getProject`,
        method: 'GET',
        params: {
          companyId,
        },
      }),
    }),

    getPaymentModeOptions: builder.query<
      IPaymentModeComboBox[],
      { companyId: number; locationId: number; biznessEventName: string }
    >({
      query: ({ companyId, locationId, biznessEventName }) => ({
        url: `paymentMode/getPaymentModeWithBiznessEvent`,
        method: 'GET',
        params: {
          biznessEventName,
          locationId,
          companyId,
        },
      }),
    }),

    getBuyerCurrentFinancialInfo: builder.query<
      IBuyerCurrentFinancialInfoApiResponse,
      IGetBuyerCurrentFinancialInfoQueryArg
    >({
      query: ({ buyerId, userId }) => ({
        url: `Buyer/getBuyerCurrentFinancialInfo`,
        method: 'GET',
        params: {
          buyerId,
          userId,
        },
      }),
      transformResponse: (
        response: IBuyerCurrentFinancialInfoApiResponse
      ): IBuyerCurrentFinancialInfoApiResponse => ({
        ...response,
        limitAvailable: Number(response?.limitAvailable) || 0,
      }),
    }),

    // ---- Real product combo api, raw response shape ----
    getProductByCompanyProductGroupId: builder.query<
      IProductComboOption[],
      IGetProductByCompanyProductGroupIdArg
    >({
      query: (arg) => ({
        url: buildProductByCompanyProductGroupIdUrl(arg),
        method: 'GET',
      }),
    }),

    // ---- Real product api mapped to your IProductOption shape ----
    getProductOptions: builder.query<
      IProductOption[],
      IGetProductByCompanyProductGroupIdArg
    >({
      query: (arg) => ({
        url: buildProductByCompanyProductGroupIdUrl(arg),
        method: 'GET',
      }),
      transformResponse: (response: IProductComboOption[]): IProductOption[] =>
        (response ?? []).map((item) => ({
          productId: Number(item.productId),
          name: item.productName ?? '',
          unitTypeId: Number(item.unitTypeId) || 0,
          productSpecification: null,
        })),
    }),

    getSalesOrderTracking: builder.query<
      IGetSalesOrderTrackingDto[],
      IGetSalesOrderTrackingQueryArg
    >({
      query: ({ fromDate, toDate, buyerId, status, salesPersonId }) => ({
        url: `SalesOrder/getSalesOrderTracking`,
        method: 'GET',
        params: {
          FromDate: dayjs(fromDate)
            .startOf('day')
            .format('YYYY-MM-DDTHH:mm:ss'),
          ToDate: dayjs(toDate).endOf('day').format('YYYY-MM-DDTHH:mm:ss'),
          BuyerId: buyerId,
          Status: status,
          SalesPersonId: salesPersonId,
        },
      }),
      providesTags: ['SalesOrderTracking'],
    }),

    getSalesOrderDetailTracking: builder.query<
      IGetSalesOrderDetailTrackingDto,
      { salesOrderId: string }
    >({
      query: ({ salesOrderId }) => ({
        url: `SalesOrder/getSalesOrderDetailTracking`,
        method: 'GET',
        params: {
          SalesOrderId: salesOrderId,
        },
      }),
      providesTags: (_res, _err, arg) => [
        { type: 'SalesOrderTracking', id: arg.salesOrderId },
      ],
    }),

    getProductInfo: builder.query<IProductInfoDto, { productId: number }>({
      query: ({ productId }) => ({
        url: `Product/getProductInfo`,
        method: 'GET',
        params: {
          productId,
        },
      }),
    }),

    getProductPrice: builder.query<
      IGetProductPriceResponse,
      { productId: number; quantity: number; companyId: number }
    >({
      query: ({ productId, quantity, companyId }) => ({
        url: `Product/getProductPrice`,
        method: 'GET',
        params: {
          productId,
          quantity,
          companyId,
        },
      }),
    }),

    // ---- Real save api ----
    saveSalesOrder: builder.mutation<
      ISaveSalesOrderResponse,
      ISalesOrderTrackingProcessCommandsVM
    >({
      query: (payload) => ({
        url: `1CD8AF55-D386-464F-B7B0-35C5D0A462FD/7873B9B8-C1BB-4764-9285-22E012C6A1FC`,
        method: 'POST',
        body: payload,
      }),
      transformResponse: (
        response: ISaveSalesOrderApiResponse
      ): ISaveSalesOrderResponse => ({
        salesOrderId: response?.salesOrderId ?? '',
        salesOrderNo: response?.salesOrderNo ?? '',
      }),
      invalidatesTags: (result) =>
        result?.salesOrderId
          ? [
              'SalesOrderTracking',
              { type: 'SalesOrderTracking', id: result.salesOrderId },
            ]
          : ['SalesOrderTracking'],
    }),
  }),
});

export const {
  useGetSalesOrderTrackingQuery,
  useLazyGetSalesOrderTrackingQuery,

  useGetBuyerOptionsQuery,
  useLazyGetBuyerOptionsQuery,

  useGetProjectByCompanyIdQuery,
  useLazyGetProjectByCompanyIdQuery,

  useGetPaymentModeOptionsQuery,
  useLazyGetPaymentModeOptionsQuery,

  useGetBuyerCurrentFinancialInfoQuery,
  useLazyGetBuyerCurrentFinancialInfoQuery,

  useGetProductByCompanyProductGroupIdQuery,
  useLazyGetProductByCompanyProductGroupIdQuery,

  useGetProductOptionsQuery,
  useLazyGetProductOptionsQuery,

  useGetSalesOrderDetailTrackingQuery,
  useLazyGetSalesOrderDetailTrackingQuery,

  useGetProductInfoQuery,
  useLazyGetProductInfoQuery,

  useLazyGetProductPriceQuery,

  useSaveSalesOrderMutation,
} = salesOrderTrackingApi;
