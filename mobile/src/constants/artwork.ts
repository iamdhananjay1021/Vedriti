import { ImageSourcePropType } from 'react-native';
import { useAppData } from '../context/AppDataContext';

const ART: Record<string, ImageSourcePropType> = {
  'daily.mandir': require('../../assets/art/daily-mandir.jpg'),
  'daily.japa': require('../../assets/art/daily-japa.jpg'),
  'daily.rashifal': require('../../assets/art/daily-rashifal.jpg'),
  'daily.aarti': require('../../assets/art/daily-aarti.jpg'),
  'tile.puja': require('../../assets/art/tile-puja.jpg'),
  'tile.appointment': require('../../assets/art/tile-appointment.jpg'),
  'tile.kundli': require('../../assets/art/tile-kundli.jpg'),
  'tile.store': require('../../assets/art/tile-store.jpg'),
  'deity.shiva': require('../../assets/art/deity-shiva.jpg'),
  'deity.ganesha': require('../../assets/art/deity-ganesha.jpg'),
  'deity.hanuman': require('../../assets/art/deity-hanuman.jpg'),
  'deity.lakshmi': require('../../assets/art/deity-lakshmi.jpg'),
  'deity.krishna': require('../../assets/art/deity-krishna.jpg'),
  'deity.durga': require('../../assets/art/deity-durga.jpg'),
  'mantra.shiva-panchakshari': require('../../assets/art/mantra-shiva-panchakshari.jpg'),
  'mantra.gayatri': require('../../assets/art/mantra-gayatri.jpg'),
  'mantra.mrityunjaya': require('../../assets/art/mantra-mrityunjaya.jpg'),
  'mantra.ganesh-mool': require('../../assets/art/mantra-ganesh-mool.jpg'),
  'mantra.hanuman-beej': require('../../assets/art/mantra-hanuman-beej.jpg'),
  'mantra.lakshmi-beej': require('../../assets/art/mantra-lakshmi-beej.jpg'),
  'mantra.krishna-dwadasakshari': require('../../assets/art/mantra-krishna-dwadasakshari.jpg'),
  'mantra.hare-krishna': require('../../assets/art/mantra-hare-krishna.jpg'),
  'rashi.aries': require('../../assets/art/rashi-aries.jpg'),
  'rashi.taurus': require('../../assets/art/rashi-taurus.jpg'),
  'rashi.gemini': require('../../assets/art/rashi-gemini.jpg'),
  'rashi.cancer': require('../../assets/art/rashi-cancer.jpg'),
  'rashi.leo': require('../../assets/art/rashi-leo.jpg'),
  'rashi.virgo': require('../../assets/art/rashi-virgo.jpg'),
  'rashi.libra': require('../../assets/art/rashi-libra.jpg'),
  'rashi.scorpio': require('../../assets/art/rashi-scorpio.jpg'),
  'rashi.sagittarius': require('../../assets/art/rashi-sagittarius.jpg'),
  'rashi.capricorn': require('../../assets/art/rashi-capricorn.jpg'),
  'rashi.aquarius': require('../../assets/art/rashi-aquarius.jpg'),
  'rashi.pisces': require('../../assets/art/rashi-pisces.jpg'),
  'aarti.hanuman-chalisa': require('../../assets/art/aarti-hanuman-chalisa.jpg'),
  'aarti.ganesh-aarti': require('../../assets/art/aarti-ganesh-aarti.jpg'),
  'aarti.jagdish-aarti': require('../../assets/art/aarti-jagdish-aarti.jpg'),
  'aarti.shiv-tandav': require('../../assets/art/aarti-shiv-tandav.jpg'),
  'aarti.lakshmi-aarti': require('../../assets/art/aarti-lakshmi-aarti.jpg'),
  'store.all': require('../../assets/art/store-all.jpg'),
  'store.gemstone': require('../../assets/art/store-gemstone.jpg'),
  'store.rudraksha': require('../../assets/art/store-rudraksha.jpg'),
  'store.yantra': require('../../assets/art/store-yantra.jpg'),
  'store.bracelet': require('../../assets/art/store-bracelet.jpg'),
  'store.puja-kit': require('../../assets/art/store-puja-kit.jpg'),
  'store.samagri': require('../../assets/art/store-samagri.jpg'),
  'kundli.janam-kundli': require('../../assets/art/kundli-janam-kundli.jpg'),
  'kundli.guna-milan': require('../../assets/art/kundli-guna-milan.jpg'),
  'kundli.dosha-nivaran': require('../../assets/art/kundli-dosha-nivaran.jpg'),
  'kundli.general-query': require('../../assets/art/kundli-general-query.jpg'),
};

export const useArt = () => {
  const { home } = useAppData();
  return (key: string): ImageSourcePropType => {
    const url = home.images?.find((i) => i.key === key)?.url;
    return url ? { uri: url } : ART[key];
  };
};
