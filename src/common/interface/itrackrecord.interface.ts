export interface ItrackRecord {
    gpstime: string;
    updatetime: string;
    speed: number;
    totaldistance: number;
    arrivedtime?: string;
    status: number;
    strstatusen?: string;
    stralarmen?: string;
    gotsrc: string;
    callon: number;
    callat: number;
    address?: string;
    course: number;
    starttime: string;
    endtime: string;
}