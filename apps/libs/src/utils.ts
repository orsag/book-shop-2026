// Initialisation
import { UpdateProductDto } from '@api';

export const EMPTY_BOOK = {
  name: '',
  alternativeHeadline: '',
  description: '',
  price: 0,
  discount: 0,
  availableCount: 0,
  product_quality: 'new',
  productType: 'BOOK',
  bookDetails: {
    id: '',
    productId: '',
    author: '',
    isbn: '',
    publisher: '',
    pageCount: 0,
    bookFormat: 'Paperback',
    category: '',
    binding: 'paperback',
    publishedDate: '',
    audioBook: false,
    audioLength: 0,
    audioLanguage: 'English',
  },
} satisfies UpdateProductDto;

export const EMPTY_GAME = {
  name: '',
  alternativeHeadline: '',
  description: '',
  price: 0,
  discount: 0,
  availableCount: 0,
  product_quality: 'new',
  productType: 'GAME',
  gameDetails: {
    id: '',
    productId: '',
    category: '',
    brand: '',

    playersMin: 2,
    playersMax: 2,
    playTimeMinutes: 30,
    producer: '',
  },
} satisfies UpdateProductDto;

export const EMPTY_GASTRO = {
  name: '',
  alternativeHeadline: '',
  description: '',
  price: 0,
  discount: 0,
  availableCount: 0,
  product_quality: 'new',
  productType: 'GASTRO',
  gastroDetails: {
    id: '',
    productId: '',
    producer: '',
    category: '',
    brand: '',
    binding: '',
    edition: 1,
    weight: 1,
  },
} satisfies UpdateProductDto;
