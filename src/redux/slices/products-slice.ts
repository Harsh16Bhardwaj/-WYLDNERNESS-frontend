import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import { apiRequest, toApiError } from '../../lib/api-client';
import type {
  ProductSummary,
  ProductDetail,
  ProductListResponse,
  CategoriesResponse,
  CategorySummary,
  FilterOptions,
  RequestStatus,
} from '../../features/products/types';

export interface ProductsState {
  items: ProductSummary[];
  totalItems: number;
  categories: CategorySummary[];
  collectionGroups: CategoriesResponse['collectionGroups'];
  filterOptions: FilterOptions | null;
  selectedProduct: ProductDetail | null;
  listStatus: RequestStatus;
  detailStatus: RequestStatus;
  categoriesStatus: RequestStatus;
  listError: string | null;
  detailError: string | null;
  categoriesError: string | null;
  currentListRequestId: string | null;
  currentDetailRequestId: string | null;
}

const initialState: ProductsState = {
  items: [],
  totalItems: 0,
  categories: [],
  collectionGroups: [],
  filterOptions: null,
  selectedProduct: null,
  listStatus: 'idle',
  detailStatus: 'idle',
  categoriesStatus: 'idle',
  listError: null,
  detailError: null,
  categoriesError: null,
  currentListRequestId: null,
  currentDetailRequestId: null,
};

export const fetchProducts = createAsyncThunk<
  ProductListResponse,
  string,
  {
    rejectValue: string;
  }
>('products/list', async (query, { rejectWithValue, signal }) => {
  try {
    return await apiRequest(`/products${query ? `?${query}` : ''}`, { signal });
  } catch (error) {
    return rejectWithValue(toApiError(error).message);
  }
});

export const fetchProduct = createAsyncThunk<
  ProductDetail,
  string,
  {
    rejectValue: string;
  }
>('products/detail', async (slug, { rejectWithValue, signal }) => {
  try {
    return await apiRequest(`/products/${encodeURIComponent(slug)}`, { signal });
  } catch (error) {
    return rejectWithValue(toApiError(error).message);
  }
});

export const fetchCategories = createAsyncThunk<
  CategoriesResponse,
  void,
  {
    rejectValue: string;
    state: {
      products: ProductsState;
    };
  }
>(
  'products/categories',
  async (input, { rejectWithValue, signal }) => {
    try {
      return await apiRequest('/categories', { signal });
    } catch (error) {
      return rejectWithValue(toApiError(error).message);
    }
  },
  {
    condition: (input, { getState }) =>
      !['loading', 'succeeded'].includes(getState().products.categoriesStatus),
  },
);

const slice = createSlice({
  name: 'products',
  initialState,
  reducers: {
    invalidateProductStock(state) {
      state.listStatus = 'idle';
      state.detailStatus = 'idle';
      state.categoriesStatus = 'idle';
      state.selectedProduct = null;
      state.currentListRequestId = null;
      state.currentDetailRequestId = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchCategories.pending, (state) => {
        state.categoriesStatus = 'loading';
        state.categoriesError = null;
      })
      .addCase(fetchCategories.fulfilled, (state, action) => {
        state.categories = action.payload.categories;
        state.collectionGroups = action.payload.collectionGroups;
        state.filterOptions = action.payload.filterOptions;
        state.categoriesStatus = 'succeeded';
      })
      .addCase(fetchCategories.rejected, (state, action) => {
        state.categoriesStatus = 'failed';
        state.categoriesError = action.payload ?? 'Categories are unavailable.';
      })
      .addCase(fetchProducts.pending, (state, action) => {
        state.listStatus = 'loading';
        state.listError = null;
        state.currentListRequestId = action.meta.requestId;
      })
      .addCase(fetchProducts.fulfilled, (state, action) => {
        // A slower response from an earlier filter must not replace the latest results.
        if (state.currentListRequestId !== action.meta.requestId) {
          return;
        }

        state.items = action.payload.items;
        state.totalItems = action.payload.totalItems;
        state.listStatus = 'succeeded';
        state.currentListRequestId = null;
      })
      .addCase(fetchProducts.rejected, (state, action) => {
        if (state.currentListRequestId !== action.meta.requestId) {
          return;
        }

        state.currentListRequestId = null;
        if (action.meta.aborted) {
          // Changing filters cancels the old request; that is not a user-facing failure.
          state.listStatus = state.items.length ? 'succeeded' : 'idle';

          return;
        }

        state.listStatus = 'failed';
        state.listError = action.payload ?? 'Products are unavailable.';
      })
      .addCase(fetchProduct.pending, (state, action) => {
        state.detailStatus = 'loading';
        state.detailError = null;
        state.currentDetailRequestId = action.meta.requestId;
        state.selectedProduct = null;
      })
      .addCase(fetchProduct.fulfilled, (state, action) => {
        if (state.currentDetailRequestId !== action.meta.requestId) {
          return;
        }

        state.selectedProduct = action.payload;
        state.detailStatus = 'succeeded';
        state.currentDetailRequestId = null;
      })
      .addCase(fetchProduct.rejected, (state, action) => {
        if (state.currentDetailRequestId !== action.meta.requestId) {
          return;
        }

        state.currentDetailRequestId = null;
        state.detailStatus = action.meta.aborted ? 'idle' : 'failed';
        state.detailError = action.meta.aborted
          ? null
          : (action.payload ?? 'This product is unavailable.');
      });
  },
});

export const selectProducts = (state: { products: ProductsState }) => state.products.items;

export const selectProductCount = (state: { products: ProductsState }) =>
  state.products.totalItems;

export const selectCategories = (state: { products: ProductsState }) =>
  state.products.categories;

export const selectCollectionGroups = (state: { products: ProductsState }) =>
  state.products.collectionGroups;

export const selectFilterOptions = (state: { products: ProductsState }) =>
  state.products.filterOptions;

export const selectSelectedProduct = (state: { products: ProductsState }) =>
  state.products.selectedProduct;

export const selectProductsLoading = (state: { products: ProductsState }) =>
  state.products.listStatus === 'loading';

export const selectProductsError = (state: { products: ProductsState }) =>
  state.products.listError;

export default slice.reducer;
export const { invalidateProductStock } = slice.actions;
