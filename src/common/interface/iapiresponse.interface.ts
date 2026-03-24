import { IdeviceGroup } from "./idevicegroup.interface";

export interface IApiResponse{
    status: number;
    cause?: string;
    token?: string;
    group?: IdeviceGroup[];
    records?: any;
    trackd?: any

}