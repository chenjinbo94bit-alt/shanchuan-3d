import type { Bounds } from './geo.ts';
export type Kind='range'|'peak'|'river'|'landform';
export interface Place {
 id:string;name:string;kind:Kind;aliases:string[];center:[number,number];bounds:Bounds;
 summary:string;facts:{label:string;value:string}[];sources:{title:string;url:string}[];
 guide?:boolean;priority:number;elevation?:number;schematic?:boolean;path?:[number,number][];
}
export const kindNames:Record<Kind,string>={range:'山脉',peak:'山峰',river:'河流 / 水系',landform:'地貌'};
export type MapMode='elevation'|'natural'|'satellite'|'science';
export interface TerrainManifest {codec?:'SCG1';tiles:Record<string,{bytes:number;sha256:string;samples?:number;sourceSha256?:string}>;bytes:number;baseMaxZoom:number;detailMaxZoom:number}
