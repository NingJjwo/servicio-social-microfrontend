export interface GenericResponse {
  mensaje: string;
}

export interface GenericData<T> {
  data: T;
}

export interface GenericListData<T> {
  data: T[];
}
