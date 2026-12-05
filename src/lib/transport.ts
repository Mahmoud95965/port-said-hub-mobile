// Transit lines — copied verbatim from the website's src/lib/constants.ts
// (TRANSPORT_NET). Real data, same source as the website; the interactive
// route planner and live /api/transit data land in stage 2.

export interface TransitLine {
  name: string;
  stops: string[];
}

export const TRANSIT_LINES: TransitLine[] = [
  {
    name: 'الأمين',
    stops: [
      'المعدية / السكن الجامعي',
      'قصر الثقافة',
      'كلية التكنولوجيا والحقوق',
      'بنك الإسكان',
      'السلام',
      'قسم الضواحي',
      'الحريتين',
      'شارع التلاتيني',
      'المنشية',
    ],
  },
  {
    name: 'الزهور',
    stops: [
      'قصر الثقافة',
      'كلية الطب والعلاج الطبيعي',
      'كلية الصيدلة',
      'شارع النصر',
      'الزهور',
      'عمر بن عبد العزيز',
    ],
  },
  {
    name: 'الـ 5000',
    stops: [
      'المعدية / السكن الجامعي',
      'كلية التربية النوعية',
      'الإفرنج',
      'حي العرب',
      'حي المناخ',
      'التعاونيات',
      'منطقة الـ 5000',
    ],
  },
  {
    name: 'السلام',
    stops: ['حي العرب', 'شارع أسوان', 'فاطمة الزهراء', 'نفيسة'],
  },
  {
    name: 'أسوان',
    stops: ['كلية الطب والعلاج الطبيعي', 'قصر الثقافة', 'شارع أسوان'],
  },
];
