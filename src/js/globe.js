// Homepage globe: "How far does your budget go?" (section built by scripts/build-destinations.cjs).
// Loaded only when the section comes near the screen, and drawn only while it is on screen.
// Land dots come from Natural Earth (public domain); prices from data/trip-finder.json.
(function () {
  var sec = document.getElementById('globe'); if (!sec) return;
  var $ = function (id) { return document.getElementById(id); };
  var cv = $('gbCanvas'), cx2 = cv.getContext && cv.getContext('2d'), box = cv.parentNode;
  var P = JSON.parse($('gb-data').textContent), LAND = '?[K2GhK0ElJf@hJbI5J`D0J]G9JXOFJVB4JUE=JPZ\\JO@8JMHFJKCAJI><JFFJJD[iJDNWJCAEJBDNJ>?IJ;GVJ:BRJ8EZJ4HcJ0C^InFgIk\\FIj<^IfDkIeZJIebWIdUEIcH4Ib]SIb:bIaF8I][WI\\D<IXTVIVGDIU\\cIT_lIR=;IQEHIPZgIPHQIM^0IM;?IMXkIK>HIJFUII\\4IH9CIHVoIG_<IF<LIEDYIDZ8IDbEIC?TICGaIB]AIA:PIAX<I@EeI=[EI=N3I<cRI<@aI<V@I;^MI:;\\I:fZI9YII9aVI8>eI8G2I7\\QI69`I6d^I5WMI54\\I4_ZI4E6I3ZUI2bbI1@1I12`I0H?I0]^I0:mHoPLHoXYHn5hHn`fHmFCHl[bHl91HlcoHkA>HkV]Hj3lHj^jHiDGHh75HhLTHg?BHgTaHgGOHf:=HeBKHd59HdJXHd=FHcReHcESHb8BHbMaHa@OHa3=H`H\\H`;JH_CWH_6FH^KeH^>SH]1AH]F`H\\9NH\\A[H[4JHZIiHZ<WHZDdHY7RHXM1HX?_HW2NHWGmHW:[HVBhHU5VHUK5HT=cHTSBHTF1HS8_HRN>HR@lHR3ZHQI9HQ;gHPD5HP6cHOLBHO?0HN1^HNG=HM9kHMB9HL4gHLJFHK=4HKRSHKEAHJ7oHJMNHI@=HI2kHHHJHH;8HGCEHG63HFKSHF>AHEFNHE9<HDAIHC47HCIWHC<EHBQdHBDRHA7@HAL_HA?MH@2;H@G[H?:IH?OhH?BVH>5DH>`BH==QH=S0H=E_H<[>H<8MH<MlH;cKH;@ZH;V9H;3HH;HgH:^FH:;UH:Q4H:fSH9YBH96QH9aOH8>^H8T=H8\\JH79YH7O8H6dWH6AgH6WFH64UH5_SH5<bH5RAH5g`H4DoH4ZNH47]H4b[H3UJH3]WH2:fH2PEH1edH1XRH15aH0`_H0SNH0[[Go8jGoNIGnchGnA7GnVVGn3eGm^cGm<3GmQRGmg1GlD@GlY_Gl6nGlalGkTZGk\\hGj:7GjOVGje5GiWcGi52Gi`0Gh=?GhR^GhELGgZlGg8;GgMZGgc9GfUgGf36Gf^4Ge;CGePbGefAGeY0Gd6?Gda=GcSkGc\\8Gb9GGbNfGbdEGbATGaW4Ga4CGa_AGa<PG`QoG`gNG`D]G`Z<G_7KG_LjG_bIG_?XG_U8G^2GG^]EG^:TG]P3G]eRG]X@G]5OG\\`MG\\S<G[[IG[8XG[N7GZcVGZ@eGZVDGZ3SGY^QGY;`GYQ@GYf_GXYMGX6\\GXaZGWTHGW\\UGV9dGVWQGU4`GU_^GU<mGTRLGTE:GTZYGS7iGSMHGSbgGS@6GSUUGR2dGR]bGR;1GRPPGQeoGQX]GQ5mGP`kGPSYGP[fGO95GONTGOd3GNVaGN41GN^oGM<>GMQ]GMYjGL79GLb7GLTeGK]3GK:BGJWnGJ`;GIRiGI[7GH8FGHMeGHcDGG@SGGV2GG3AGG^?GF;NGFPmGFY;GE6JGEaHGET6GD\\CGD9RGCW?GC_LGB<[GBR:GBZGGA7VGAM5GAUCG@]PG?:_G?P>G?XKG>`YG>SGG=[TG=8cG=NBG<A0G<VOG<3^G<^]G;;lG;QKG;YXG:aeG:TSG9\\aG9:0G8dnG8B=G8W\\G8_iG7=8G7RWG7ZeG684G6@AG5U`G5]mG5;<G4P[G4XiG4KWG3a6G3SdG3\\1G29@G2ANG1VmG14<G1_:G0<IG0QhG0Z5Fo7DFoU1Fo]>Fn:MFnOlFneKFmX9Fm`FFl=VFlS5Fl[BFk8QFk@^FkV=Fk3LFj^JFj;ZFjQ9FjYFFiaSFhTAFh\\OFh9^Fgd\\FgAkFgWJFg_WFf<fFfREFfZSFe7bFeUNFd][Fd:jFcPIFcXWFcKEFb`dFb>3FbSRFb[_Fa8nFaA;F`V[F`^hF`<7F`QVF_YcF_T_F^\\lF]:;F]OZF]e9F]BHF]WgF\\`4F\\=CF\\RcF[[0F[8?F[@LFZUkFZ^8FY;GFYPgFYY4FYKbFX>PFXSoFX\\<FW9KFWNkFWAYFVW8FV_EFV<TFVR3FUZ@FUU<FT]IFS:XFSP7FSBeFSXDFRK3FR`RFR=aFRS@FR[MFQ8\\FQN;FQ@iFPVHFP^VFP;eFOQDFOYQFO>mFNTLFN\\ZFM9iFMOHFMdgFMB6FMWUFL_bFL=1FLRPFLZ^FK7mFKMLFK@:FJUYFJ]fFJ;5FIPTFICCFIXbFIKPFH`oFH>>FHS]FH[jFG99FGNXFGAGFGVfFG_3FF<BFFQaFFYnFEb<FETjFD]7FD:FFDOeFCBSFCX2FCJaFC`@FB=OFBRnFB[;FB8JFAMiFA@WFAV6FA^DF@;SF@Q2F@Y?F?KmF?aLF?>[F?T:F>\\HF>9WF>O6F>dUF=AdF=WCF=_PF=<_F<R>F<ZLF<M:F;?hF;UGF;]TF::cF:PBF:C1F:XPF:`]F9=lF9SKF9[XF88gF8NFF8A5F8VTF7^aF7<0F7QOF7Y\\F6aiF6?9F5TXF5\\eF5:4F5OSF4BAF4W`F4_mF3==F3R\\F3ZiF3MWF2@EF2UdF2^1F1;AF1P`F1XmF0K[F0a:F0>IF0ShF0\\6Eo9EEoNdEoAREnW1En_>En<MEnQlEmZ:EmLhEmbGEl?VElU5El]BEl:QEkP0EkB^EkX>Ek`KEj=ZEjS9Ej[FEj8UEiN4Ei@bEiVBEi^OEh;^EhQ=EhYJEgaWEg>fEgTFEg\\SEf9bEfOAEfWNEe_[Ee<jEeRJEdZWEdMEEd@3EcUREc]_Ec:nEcPNEbC<EbX[Eb`hEa>7EaSVEa[cEa92E`NRE`A@E`V_E`^lE_<;E_QZE_YgE_LVE^?DE^TcE^]0E]:?E]O^E]WkE]`9E\\=HE\\RgE\\[4E[MbE[@PE[UoEZ^=EZ;LEZPkEZCYEYY8EYKfEYaEEY>TEYT3EX\\AEX9PEXNoEXA]EWW<EW_IEW<XEWR7EVZEEVM3EV?aEUU@EU]MEU:\\ETP;ETBjETXIET`VES=eESSDES[QES8`ERN?ER@nERVMER^ZEQ;iEQQHEQYUEQLCEPacEP?2EPTQEP\\^EO9mEOOLEOWYEO_gEN=6ENRUENZbEMMPEM@>EMU]EM]kEL;:ELPYELXfEKa3EK>BEKSaEK[oEJ9>EJN]EJAKEJVjEI_7EI<FEIQeEIZ3EHLaEH?OEHTnEG];EG:JEGOiEGBXEFX7EF`DEF=SEFS2EE[?EEMmEE@\\EDV;ED^HED;WEDQ6ECYCECL1ECaPEC>`EB\\LEB9[EBO:EBAhEAWGEA_TEA<dE@RCE@ZPE@M>E@?lE?UKE?]XE?:hE?PGE>XTE>`aE=>0E=SOE=[]E=8lE=NKE<A9E<VXE<^eE<<4E;QSE;YaE;LOE:?=E:T\\E:\\iE::8E9OWE9BEE9WeE9`2E8=AE8R`E8ZmE8M[E7@IE7UiE7^6E7;EE6Y1E6a>E5>ME5\\:E59IE4NhE4AVE4W5E4_BE3<QE3R1E3Z>E3LlE2bKE2?ZE2U9E2]FE2:UE1P5E1XBE1`OE0=^E0S=E0[JE0@gDoVFDo^SDn;bDnYNDnL=Dm>kDmTJDm\\WDm9fDlOEDlWRDl_`Dk<oDkRNDkZ[Dk@7DjUVDj]dDj;3DiPRDiX_Di`lDh>;Dh[hDh97DhVcDg_0Dg<?DfYlDfLZDfb9De?HDeTgDe]4De:CDdObDdX0DdJ^Dd`=Dc=LDcRkDc[8DcMfDc@UDbV4Db^ADb;PDbY<DaKjDa>YD`\\ED`9TD`O3D`W@D__ND_<]D_ZID^?eD]UDD]]RD]:aD]P@D]XMD\\K;D\\=iD\\SHD[[VD[8eD[NDD[A2DZVQDZ^^DZ;mDZYZDYLHDY?6DYTUDX\\bDX:1DXOPDXW^DW_kDW=:DWRYDWZfDVMTDV@CDVUbDV]oDU;>DUXjDTKXDT>GDT\\3DS9BDSVnDS_;DR<KDRZ7DQ?SDQU2DQ]?DP:ODPOnDPX;DPJiDO`HDO=WDOS6DO[DDO@`DNV?DN^LDM;[DMQ:DMYHDML6DM>dDL\\PDL9_DLO>DKWLDK_YDK<hDJRGDJZTDJ@0DIUPDI]]DI:lDIXXDHKFDH>4DHSTDG[aDG90DGNODGV\\DF<8DFQXDFYeDEb2DE?ADET`DE\\mDD:<DDWiDC=EDCRdDC[1DB@NDBUmDB^:DA;IDAPhDAY5DAKdD@>RD@\\>D@9MD?W9D?<VD>R5D>ZBD>?^D=U=D=]KD=:ZD=XFD<K4D<=bD<SAD;[OD;VJD:;fD:QED:YSD9>oD9\\[D89jD8OID8WWD7_dD7=3D7RRD7Z_D6U[D6]hD5;7D5PVD5XcD5KQD4>@D4S_D4[lD49;D3NZD3VgD3<DD2QcD2Z0D2?LD1TkD1]9D1:HD1OgD1X4D0JbD0=PD0RoD0[=CoV8Cn^ECn;TCnQ3CnYACmKoCm>]Cm\\ICl9XClWECl<aCkR@CkZMCk?jCjUICj]VCj:eCiXQCiK?Ci=nChSMCh[ZChNHChVUCg^bCg<2CgQQCgY^CfakCf?:CfTYCf\\fCe:6CeOUCeWbCe_oCd=>CdR]CdZkCcMYCcUfCc^3Cb;BCbPaCbXoCb>KCaSjCa\\7Ca9FCaW3C`<OC`QnC_Z;C_LiC_?WC_U7C^]DC^:SC^X?C]=[C]S;C][HC\\VCC\\^PC[;_C[YLC[L:CZaYCZ>hCZTGCZ\\TCZ9cCZWPCY<lCXRKCXZXCXMGCX@5CWUTCW]aCW;0CWX\\CV`jCV>9CVSXCV[eCUV`CU<=CTYiCTLWCS?ECSTdCS]2CS:ACRWmCR`:CR=ICQRhCQ[6CQMdCQV1CP^>CP;MCPY:COKhCOaGCO>VCOT5CO\\BCN9QCNW>CN<ZCMR9CMZFCMM4CL?cCLUBCL]OCL:^CLXJCKK8CK`XCK=gCKSFCJ[SCJVNCI^\\CI;kCIYWCHLECH?3CHTRCH\\`CG9oCGW[CG=7CFRVCFZdCFMRCEU_CE]lCE;;CEXhCDKVCDa5CD>DCDScCC\\0CCVlCB<HCBQgCBZ4CALbCA?QCAU0CA]=C@:LC@X8C@JfC@=UC?S4C?[AC?V<C>^IC>;YC>YEC=L3C=>aC=T@C=\\MC<WIC<<eC;RDC;ZRC;M@C:UMC:]ZC::iC:XVC9KDC9>2C9SQC8[^C8NLC8VZC7^gC7<6C7QUC7YbC6LPC6?>C6T^C6\\kC5::C5OYC5WfC5=BC4RbC4ZoC4M]C4UjC3^7C3;FC3Y3C2KaC2>OC2SnC2\\;C1W7C1<SC0R2C0Z?C0LnBoU;Bo]HBo:WBoP6BnXCBnK2Bn`QBn=`BnS?Bn[LBmN:BmVGBm^UBl;dBlYPBlL>Bk>lBkTKBk\\YBkOGBjWTBj=0BiROBiZ]BiMKBiUXBh]eBh;4BhPSBhXaBgKOBg>=BgS\\Bg[iBfNWBfVeBf_2Be<ABeQ`BeYmBeL[Be?JBdTiBd]6BdOdBdX1BcJ_Bc=NBcRmBc[:BbMhBbV5Bb^CBa;RBaQ1BaY>BaKlBaT9B`\\GB`O5B`WBB_<^B_R=B_ZKB^M9B^UFB^]SB]:bB]PAB]XOB]K=B\\=kB\\SJB\\[WB\\NEB[VSB[^`B[;oB[QNB[Y[BZLIBZTWBZ\\dBYORBYW_BY=<BXR[BXZhBXMVBWUcBW^0BW;@BWP_BVXlBVKZBV\\4BUNcBUW0BU<LBTQkBTZ9BTLgBSU4BS]ABSOoBRX=BRJkBRS8BQ[EBQN3BQVABQ^NBP;]BPQ<BPYIBPL7BOTEBO\\RBOO@BNWMBN<iBNRIBMZVBMMDBMUQBM]^BL:mBLPMBLXZBLKHBKSUBK[bBKNQBJV^BJ^kBJ<:BJYfBILUBI?CBITbBI\\oBH:>BHO]BHWjBHJYBGRfBG[3BGMaBFUnBF^<BF;KBFPjBEY7BEKeBE\\@BDNnBDW;BD<WBCR6BCZDBCM2BBU?BB]LBBP:BAXHBAK6BASCBA[PB@N>B@VLB@^YB?;hB?QGB?YTB?LBB>\\]B>OKB>WXB=JFB=RTB=ZaB<MOB<U\\B<]jB;;9B;PXB;XeB;KSB:S`B:[nB:N\\B:ViB9<EB9Z2B8L`B8?NB8]:B7OhB7X6B7JdB7S1B6[>B6MlB6V:B5^GB5;VB5Q5B5YBB4L0B4\\KB3O9B3WFB3J4B3<cB2RBB2ZOB2M=B2]WB1PFB1XSB0KAB0SNB0[[B0NJAoVWAo<3AnQRAnY`AnLNAn\\hAmOVAmWdAmJRAlR_AlZlAlMZAk^5Ak;DAkPcAjY0AjK^AjSlAj\\9AiNgAiW4AiIbAh<PAhR0AhZ=AhLkAg]EAgP4AgXAAfJoAfS<Af[IAeN8Ae^RAd;aAdQ@AdYMAdL<AdTIAc\\VAcODAcWQAbJ@AbRMAbZZAaMHAa]cAaPQA`X^A`KLA`SYA_[gA_NUA_^oA^<>A^YkA^LYA]TfA]]3A]OaA\\WoA\\J]A\\RjA\\[7A[MeA[^@AZPnAZY;AZKiAYT7AY\\DAYO2AYW?AXImAX<\\AXM6AWUCAW]QAVP?AVXLAVK:AVSGAU[UAUNCAU;lATQKATYYATLGAS?5ASTTAS\\aASOOARW]ARJKARRXAQZeAQMSAQP\\APXiAPKWAOSeAO\\2AON`AOI[AN<JANQiANLdAMU1AM]>ALOmALX:ALJhALS5AK[BAKN1AK3MAJQ9AJYGAJL5AITBAI\\OAIO=AHWKAHJ9AH<gAHRFAHZSAGMAAG?oAGPJAFXWAFKEAE>3AESSAE[`AENNAE<7ADQWADLRACT_ACO[ABWhABJVABRcAA[0AAM_AA@MAAPgA@Y4A@KcA?T0A?\\=A?NkA>IgA><UA>LoA=]JA<P8A<XEA<K3A<S@A;[NA;N<A;;eA:QDA:L@A9TMA9\\ZA9OHA8WVA8JDA8=2A8RQA8MLA7PUA6XbA6KPA6>?A5S^A5[kA5NYA5<CA4QbA4L]A3TjA3]8A3OfA2X3A2JaA2RnA1[<A1MjA1Q2A0Y@A0Kn@oT;@o\\H@oO6@oJ2@n<`@nM:@mPC@lXP@lK>@l=m@kSL@k[Y@kNG@k<1@jQP@jLK@iTX@iOT@iWa@hJO@h==@hR\\@hZi@gMX@gP`@fXn@fK\\@fSi@e\\6@eNd@eI`@d<N@dQm@dLh@cP1@cX>@bJl@b=Z@bS:@b[G@aN5@aQ>@`L9@`TF@_\\S@_OB@_J=@^<k@^MF@]PN@]X[@\\KJ@\\>8@\\SW@\\[d@[NR@[^m@ZQ[@ZLV@ZO_@YWl@YJZ@X=H@XRg@X[5@XMc@WPk@WKg@VT4@V\\A@UNo@UIk@UR8@TM3@TP<@SXI@SK7@R=f@RSE@R[R@RN@@QQI@QLD@P\\_@OOM@OJH@OMQ@NPY@MKU@L>C@LSb@L[o@LN]@LIY@KQf@KLa@JOj@IX7@IJe@IS3@HMn@HQ7@GL2@F>`@F\\L@FO;@FJ6@ERC@EM?@DPG@CXU@CKC@C>1@CSP@B[]@BNK@BQT@ALO@A\\j@@OX@@We@?JS@?M\\@>Pe@=K`@=>N@=\\:@<Ni@<Id@;_C@;R1@;Lm@;P5@:XB@9K1@9S>@9N9@8QB@8L=@7>k@7\\X@6OF@6JA@6RN@5MJ@5PR@4KN@3NV@3IR@2Q_@2LZ@1]5@0Oc@0X0@0J^@0Mg?oQ0?nKk?m>Y?m\\F?mO4?mIo?lR<?lM8?kP@?jXN?jK<?j[V?iND?iQM?hLH?h\\c?gOQ?gJL?fRZ?fMU?eP^?eKY?dSf?dNb?c_<?cQj?bLf?bOn?aX<?aJj?`N2?`@`?_Q;?_L6?^>d?^\\Q?^O??]J:?]_Y?]RH?\\MC?\\PL?[KG?[ST?ZNP?ZA>?ZQX?YLT?XO\\?XJX?WRe?WM`?V@N?VPi?UKd?UT1?TNm?TA[?T_G?SR5?SM1?S?_?RP9?RXG?QK5?QSB?QN=?PQF?OLA?OOJ?NB8?NJE?N_e?MRS?MMN?M@<?MPW?LKR?KS_?KN[?KAI?JQc?JL_?I?M?IOg?HBV?HJc?HS0?GMk?G@Z?GQ4?FKo?FO8?EAf?E_R?DRA?DM<?C?j?CPE?CK@?BSM?B[Z?ANI?AA7?AQQ?@LM?@OU??BC??JQ?>R^?>MY?>@G?=Pb?=K]?<Nf?;AT?;Qo?;Lj?:P3?9Ba?9Jn?9S;?8N7?8@e?8Q??7L;?6OC?6B1?5_^?5RL?5MG?4@5?4PP?3X]?3KK?3SX?3[f?2NT?2AB?2Q\\?1O`?0BO?0J\\>oRi>oMd>n@S>n^?>nPm>nC[>mKh>mO1>lA_>lR:>kM5>kP>>jBl>jK9>jSF>iNB>iA0>i^\\>hQJ>hON>gB=>fRW>fMR>e@A>eP[>dCI>d\\1>cN_>cAM>cQh>bOl>aBZ>aJg>`S4>`[A>`N0>_@^>_^J>_Q8>_Cf>^O<>]Aj>]RE>\\PI>[C7>[SR>ZNM>ZA;>YQV>YOZ>WBH>WRb>WM^>V@L>V^8>VPf>UCT>U\\<>TNj>TAX>TR3>SP7>RBe>RS?>Q[M>QN;>P@i>PQC>PD2>OOG>NB6>NRP>M@:>M]f>LPT>LCB>LNX>KAF>JQa>JOe>HBS>HRm>HMi>G@W>G^C>FQ1>FC`>F\\G>EO5>EAd>ER>>D?h>C]T>CPB>CC0>C[X>BNF>AA4>AQO>AD=>@OS>?BA>?R[>>@E>>^1>=P_>=CM>=\\5><Nc><AQ>;_>>;Ql>;]B>:P0>9B^>9N4>8@b>8^N>7Q=>7Ck>7OA>6Ao>6RI>5@3>4]_>4PM>4C;>4[c>3NQ>2A?>2QZ>2DH>1O^>0BL>0`8>0Mb=o@P=o^<=nPj=nCY=n\\@=mNn=mA]=l_I=lR7=l?a=k]M=kP;=jBi=j`V=jN?=i@m=iQH=hD6=hOL=gB:=gRT=f@>=e]j=ePX=eCG=ea3=d[n=dN\\=cAK=c_7=cQe=cDS=bOi=aBW=aMm=`@[=`Q6=_Cd=_aP=^\\K=^O:=^Ah=]RB=]E0=]?l=\\]X=\\PF=[C4=[NJ=ZA8=Z^e=YQS=YDA=Yam=YOW=XBE=XEN=W@I=V^5=VPd=VCR=V\\9=UNh=TAV=TR0=TD^=SbK=S?Z=SP4=RBb=R`O=REk=QN8=Q@f=QQA=PCo=Pa[=O\\W=OOE=OB3=NE<=N@7=MPQ=LC@=L`l=LNU=KAD=KQ^=JDL=Jb9=JOb=IBP=IEY=H@T=GPo=GC]=FaI=F\\E=FO3=EAa=ER;=DDj=DbV=D?e=DP?=CBn=CF6=BNC=Bcb=BA2=BQL=AD:=Aaf=@OP=@B>=?EG=?@B=>P]==CK==FS=<Na=<AO=<Qi=;DW=;bD=;?S=:Om=:B[=:Ed=9cP=8@_=8Q:=8Ch=7O>=6Al=6E5=5ba=5@0=5PK=4C9=4FA=3NO=3A==2QW=2DE=2b2=1\\m=1O[=0BI=0ER<o@M<oPh<nCV<nNl<mAZ<mR4<lDc<lbO<k?^<k]J<kP8<kBg<kEo<jN<<i@k<iQE<iD3<ha`<hOI<gB7<gE@<fbl<f@;<f]h<ePV<eCD<eFL<dNZ<dAH<cQb<cDQ<cb=<bOf<aBU<aE]<`@Y<`Q3<_Ca<_O7<^Ae<^R@<]Dn<]?i<\\PD<\\C2<[F:<[NH<ZA6<ZQP<YD><YOT<XBB<XEK<Wc7<W@F<VPa<VCO<VNe<TAS<TQn<TD\\<SP2<RB`<REh<Q@d<QQ><PCl<POB<OB0<NE9<N@4<MPO<LC=<LFF<KNS<KAA<KQ[<JDJ<JO_<IBN<IEV<H@R<GPl<GCZ<FO0<EA^<ER9<DDg<DP=<CBk<CF3<B@o<AQI<AD8<@OM<?B<<?ED<>@@<>PZ<=CH<=a4<<N^<<AL<;Qg<;DU<;Ok<9BY<9Ea<8@]<8Q7<7Ce<7O;<6Ai<6RD<5E2<5PH<4C6<3`b<3NL<2A:<2QU<1DC<1OY<0BG<0EO;o@K;nPe;nCS;ma@;mNi;lAW;lR2;kD`;kbL;kP6;jBd;j`P;iEm;iN:;i@h;hQB;hD1;hOF;fB5;fE=;ePS;dCA;d`n;cS\\;cNW;cAE;cQ`;bDN;bOd;`BR;`EZ;_@V;_Q0;^C_;^O4;]Ac;]R=;\\Dk;\\bW;[PA;[Bo;Z`[;ZNE;YA3;YQN;XD<;XOR;WB@;W_l;VEH;VP^;UCL;Ta9;TSg;TNb;SAP;S4?;S<L;RQk;RDY;R7G;RbE;R?T;R2C;QGb;Q:P;QOo;QB];QX<;Q5K;PJj;P`I;P=X;PS8;P0G;PEf;P[E;P8T;PN3;OcR;O@a;OV@;O3O;OHn;O^M;O;\\;OQ<;Of[;OCj;NYI;N6X;NL7;NaV;N>e;NTD;NG2;N\\Q;MO@;Md_;MAn;MWM;M_Z;Mgg;LE6;Lbc;LPL;KC:;K`g;JSU;JNP;JA>;IQY;IDG;HO];GBK;G`7;GET;FPi;ECX;EaD;DNm;DA\\;C_H;CDd;BbQ;BP:;ABh;A`U;ASC;@N>;@QG;?D5;?aa;>OK;=B9;=_e;=EA;<PW;;CF;;a2;;S`;:N[;:AJ;:DR;9b>;8Oh;7BV;7`B;7E_;6Q5;5Cc;5aO;4O9;4Ag;3_S;3Do;3b\\;2PE;1C3;1``;1SN;0NI;0QR:oD@:oal:nOV:nBD:m`0:mEM:mc9:lPc:kCQ:ka=:kNg:jAU:j_A:iD]:ibJ:hP3:hBa:g`N:gS<:g^R:eQ@:eCn:eaZ:eOD:dB2:d_^:cE;:cbg:bPP:af0:aC?:a`k:aSY:`NT:`AC:`^o:_DK:_b8:^Oa:^BO:]`<:]EX:\\cD:\\^@:[Pn:[C\\:[aH:[O2:ZA`:Z_L:YDh:YbU:XP>:WBm:W`Y:WSG:W^]:UQK:UD9:Uae:TOO:TB=:S_i:SEF:Rc2:R]m:QP\\:QCJ:Qa6:QN`:PAN:P_::ODV:ObC:NOl:MBZ:M`G:MS5:LcO:L^K:KQ9:KCg:KaS:JO=:JAk:I_W:IE4:Hb`:HPJ:GC8:G`d:FSR:FNN:FA<:E^h:EQV:EDD:Eb1:DOZ:CBH:C`5:Cc=:B^9:APg:ACU:AaA:@Nk:?AY:?_E:?bN:>P7:=Bf:=`R:<S@:<c[:;^V:;QD:;D2::a_::OH:9B6:9_c:8bk:7PU:7CC:6`o:6NY:5AG:5_3:4DO:4b<:4Oe:3BT:2`@:2cH:1^D:1Q2:0C`:0aL:0O69oAd9o_P9nbY9mPC9lC19l`]9lcf9kA59k^a9jD=9jaj9iOS9hBA9h_n9hc69g^29fP`9fCN9fa:9eNd9dAR9d_>9dbG9cP19bB_9b`K9acT9`^O9`Q=9_Ck9_aX9_OA9^Ao9^_\\9]bd9\\PN9[C<9[`h9[d19ZA@9Z^l9YDI9Yb59XO^9WBM9W`99WcB9V^=9UPk9UCY9UaF9TNo9SA]9S_J9SbR9RP<9QBj9Q`V9Pc_9O@n9O^Z9OD69Nac9NOL9MB;9M_g9Lbo9KPY9JCG9Ja39JAK9I_79Hb@9GOj9FBX9F`D9FcM9E^H9DCd9CaQ9CO:9BAh9B_U9Ab]9@PG9@C59?`a9?cj9>A99>^e9=an9<OX9;BF9;`29;c;9:CR99a?98AV97_C97bK96P595Bc94cX93^S92a\\91OE91B490_`90bi8oPR8nC@8nAD8l_18lb98kOc8jBQ8jcF8h^A8gC]8gaJ8fO38fAb8e_N8ebV8dBn8cA28a^^8aag8`OQ8_B?8^c48]CK8\\AO8ZbD8YB\\8WcQ8VAm8Sbb8RC98PA=8Ob28MBJ8Lc?8JA[8HbP8FBg8E@k8CB88@bm8?AI8<b=8:BU89@Y88Af85g_84A680BC7mAT7igM7h@d7dB17aAB7]A_7UA07Pc17LAM7IAj7AA;7<fE76AX74@i6ofb6nAF6g@W6aA46YAQ6Q@b6KA?6B@P6=@m64AJ5k@[5eA85[AU5Q';
  var still = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var R = Math.PI / 180, W = 0, H = 0, rad = 0, rot = -92, tilt = 16, spin = 0, aim = null, on = 'thailand', fit = [], spots = [], seen = false, raf = 0, held = false;
  var esc = function (t) { return String(t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var inr = function (n) { return n >= 1e5 ? '₹' + (n / 1e5).toFixed(2).replace(/\.?0+$/, '') + ' lakh' : '₹' + n.toLocaleString('en-IN'); };
  var clamp = function (x, a, b) { return Math.min(b, Math.max(a, x)); };
  var find = function (s) { for (var i = 0; i < P.length; i++) if (P[i].s === s) return P[i]; };

  // Land is packed two characters per number: (lon + 180) * 10, then (lat + 90) * 10, in base 64 from char 48
  var dots = [];
  for (var i = 0; i < LAND.length; i += 4) {
    var n = function (k) { return (LAND.charCodeAt(k) - 48) * 64 + LAND.charCodeAt(k + 1) - 48; };
    var lo = (n(i) / 10 - 180) * R, la = (n(i + 2) / 10 - 90) * R;
    dots.push([Math.cos(la) * Math.sin(lo), Math.sin(la), Math.cos(la) * Math.cos(lo)]);
  }
  var vec = function (lat, lon) { lat *= R; lon *= R; return [Math.cos(lat) * Math.sin(lon), Math.sin(lat), Math.cos(lat) * Math.cos(lon)]; };
  var HOME = vec(28.614, 77.209);
  P.forEach(function (p) {
    p.v = vec(p.la, p.lo);
    var w = Math.acos(clamp(HOME[0] * p.v[0] + HOME[1] * p.v[1] + HOME[2] * p.v[2], -1, 1)), s = Math.sin(w) || 1; p.arc = [];
    for (var k = 0; k <= 32; k++) {
      var a = Math.sin((1 - k / 32) * w) / s, b = Math.sin(k / 32 * w) / s, up = 1 + Math.sin(k / 32 * Math.PI) * Math.min(w * .16, .2);
      p.arc.push([(a * HOME[0] + b * p.v[0]) * up, (a * HOME[1] + b * p.v[1]) * up, (a * HOME[2] + b * p.v[2]) * up]);
    }
  });

  var size = function () {
    var d = Math.min(window.devicePixelRatio || 1, 2); W = box.clientWidth; H = box.clientHeight;
    cv.width = W * d; cv.height = H * d; cx2.setTransform(d, 0, 0, d, 0, 0); rad = Math.min(W, H) * .42;
  };
  var draw = function (t) {
    var ca = Math.cos(rot * R), sa = Math.sin(rot * R), ct = Math.cos(tilt * R), st = Math.sin(tilt * R), mx = W / 2, my = H / 2;
    // to screen: x, y, depth (more than 0 = facing us)
    var pr = function (v) { var x = v[0] * ca + v[2] * sa, z = v[2] * ca - v[0] * sa; return [mx + x * rad, my - (v[1] * ct - z * st) * rad, v[1] * st + z * ct]; };
    cx2.clearRect(0, 0, W, H);
    var g = cx2.createRadialGradient(mx - rad * .4, my - rad * .45, rad * .1, mx, my, rad);
    g.addColorStop(0, '#2c4468'); g.addColorStop(1, '#101c30');
    cx2.fillStyle = g; cx2.beginPath(); cx2.arc(mx, my, rad, 0, 7); cx2.fill();
    cx2.fillStyle = '#efe5d7'; var s = Math.max(1.4, rad / 150);
    for (var i = 0; i < dots.length; i++) { var p = pr(dots[i]); if (p[2] > .03) { cx2.globalAlpha = .18 + p[2] * .6; cx2.fillRect(p[0] - s / 2, p[1] - s / 2, s, s); } }
    cx2.globalAlpha = 1; spots = [];
    var route = function (d) {
      var sel = d.s === on, pen = false, plane = null, ft = still ? -1 : (t * .00022 + d.lo * .013 + 9) % 1;
      cx2.strokeStyle = sel ? '#f0a559' : 'rgba(232,130,80,.75)'; cx2.lineWidth = sel ? 3.5 : 1.3; cx2.beginPath();
      for (var k = 0; k <= 32; k++) {
        var q = pr(d.arc[k]), far = q[2] < 0 && Math.hypot(q[0] - mx, q[1] - my) < rad;
        if (far) { pen = false; continue; }
        if (pen) cx2.lineTo(q[0], q[1]); else cx2.moveTo(q[0], q[1]);
        pen = true; if (!plane && ft >= 0 && k / 32 >= ft) plane = q;
      }
      cx2.stroke();
      if (plane) { cx2.fillStyle = '#fff'; cx2.beginPath(); cx2.arc(plane[0], plane[1], sel ? 4 : 2.2, 0, 7); cx2.fill(); }
      var e = pr(d.v); if (e[2] <= 0) return;
      spots.push([e[0], e[1], d.s]);
      cx2.fillStyle = sel ? '#f0a559' : '#e8824f'; cx2.beginPath(); cx2.arc(e[0], e[1], sel ? 8 : 4.5, 0, 7); cx2.fill();
    };
    fit.forEach(function (d) { if (d.s !== on) route(d); });
    var name = function (v, text, font, dx) {
      var q = pr(v); if (q[2] <= .05) return;
      cx2.font = font; var w = cx2.measureText(text).width, x = q[0] + dx + w > W - 6 ? q[0] - dx - w : q[0] + dx;
      cx2.lineWidth = 5; cx2.lineJoin = 'round'; cx2.strokeStyle = '#101c30'; cx2.strokeText(text, x, q[1] + 6); cx2.fillStyle = '#fff'; cx2.fillText(text, x, q[1] + 6);
    };
    var h = pr(HOME); if (h[2] > 0) { cx2.fillStyle = '#fff'; cx2.beginPath(); cx2.arc(h[0], h[1], 5, 0, 7); cx2.fill(); }
    var cur = find(on); if (cur) route(cur);
    name(HOME, 'India', '700 14px Inter,system-ui,sans-serif', -44);
    if (cur) name(cur.v, cur.n, '900 19px Fraunces,Georgia,serif', 14);
  };
  var tick = function (t) {
    raf = 0; if (!seen) return;
    if (aim) {
      var dr = ((aim[0] - rot + 540) % 360) - 180, dt = aim[1] - tilt, k = still ? 1 : .07;
      rot += dr * k; tilt += dt * k; if (Math.abs(dr) + Math.abs(dt) < .3) aim = null;
    } else if (!held && !still) { rot += spin; spin *= .95; if (Math.abs(spin) < .02) rot -= .025; }
    draw(t); if (!still || aim || held) raf = requestAnimationFrame(tick);
  };
  var wake = function () { if (!raf && seen) raf = requestAnimationFrame(tick); };

  var card = function () {
    var d = find(on), c = $('gbCard'); if (!d) return;
    c.href = '/destinations/' + d.s + '.html'; c.setAttribute('data-dest', d.s);
    c.innerHTML = '<img src="' + esc(d.i) + '" alt="" width="640" height="400"><span class="gb-in"><b><img src="' + esc(d.f) + '" alt="" width="24" height="18">' + esc(d.n) + '</b><span>from ' + inr(d.c) + ' for 5 days</span><span class="vt ' + esc(d.v0) + '">' + esc(d.vl) + '</span><em>Read the guide →</em></span>';
  };
  var pick = function (s, turn) {
    on = s; card(); $('gbPlace').value = s; if (turn) { var d = find(s); aim = [-(d.lo * .75 + 77 * .25), clamp(d.la * .5 + 8, -30, 45)]; } wake();
  };
  var budget = function () {
    var b = +$('gbBudget').value; $('gbOut').textContent = inr(b); $('gbBudget').setAttribute('aria-valuetext', inr(b));
    fit = P.filter(function (d) { return d.c <= b; });
    $('gbCount').innerHTML = '<b>' + fit.length + ' of our ' + P.length + ' places</b> fit';
    $('gbPlace').innerHTML = fit.slice().sort(function (x, y) { return x.n.localeCompare(y.n); }).map(function (d) { return '<option value="' + esc(d.s) + '">' + esc(d.n) + ', ' + inr(d.c) + '</option>'; }).join('');
    var ok = fit.some(function (d) { return d.s === on; });
    if (ok) pick(on); else if (fit.length) pick(fit.slice().sort(function (x, y) { return y.c - x.c; })[0].s, true);
  };
  var ga = function (what) { if (window.gtag) window.gtag('event', 'globe_use', { action: what, destination: on }); };

  $('gbBudget').addEventListener('input', budget);
  $('gbBudget').addEventListener('change', function () { ga('budget'); });
  $('gbPlace').addEventListener('change', function () { pick(this.value, true); ga('list'); });
  $('gbCard').addEventListener('click', function () { ga('guide'); });
  var from = null;
  cv.addEventListener('pointerdown', function (e) { from = [e.clientX, e.clientY, 0]; held = true; aim = null; spin = 0; wake(); });
  cv.addEventListener('pointermove', function (e) {
    if (!from) { cv.style.cursor = near(e, 16) ? 'pointer' : 'grab'; return; }
    var dx = e.clientX - from[0], dy = e.clientY - from[1]; rot += dx * .3; spin = dx * .06;
    if (e.pointerType === 'mouse') tilt = clamp(tilt + dy * .15, -40, 55);
    from = [e.clientX, e.clientY, from[2] + Math.abs(dx) + Math.abs(dy)]; wake();
  });
  var near = function (e, m) { var b = null, r = cv.getBoundingClientRect(); spots.forEach(function (s) { var d = Math.hypot(s[0] - e.clientX + r.left, s[1] - e.clientY + r.top); if (d < m) { m = d; b = s[2]; } }); return b; };
  var end = function (e) { if (from && from[2] < 6 && e.type === 'pointerup') { var s = near(e, 26); if (s) { pick(s); ga('globe'); } } from = null; held = false; };
  ['pointerup', 'pointercancel', 'pointerleave'].forEach(function (k) { cv.addEventListener(k, end); });

  if (!cx2) return;
  size(); budget(); sec.classList.add('on');
  window.addEventListener('resize', function () { size(); wake(); if (still) draw(0); });
  if (document.fonts && document.fonts.load) document.fonts.load('900 19px Fraunces').then(wake, function () {});
  if ('IntersectionObserver' in window) new IntersectionObserver(function (en) { seen = en[en.length - 1].isIntersecting; wake(); }).observe(cv); else { seen = true; wake(); }
})();
