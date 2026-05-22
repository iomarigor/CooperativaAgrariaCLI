const fs = require('fs');
const path = require('path');

// Script para generar íconos de la app desde logo_app.png
// Requiere instalar sharp: npm install --save-dev sharp

const sharp = require('sharp');

const logoPath = path.join(__dirname, '../src/assets/images/logo_app.png');

// Configuración de íconos para Android
const androidIcons = [
  { folder: 'mipmap-mdpi', size: 48 },
  { folder: 'mipmap-hdpi', size: 72 },
  { folder: 'mipmap-xhdpi', size: 96 },
  { folder: 'mipmap-xxhdpi', size: 144 },
  { folder: 'mipmap-xxxhdpi', size: 192 }
];

// Configuración de íconos para iOS
const iosIcons = [
  { name: 'AppIcon-20x20@2x.png', size: 40 },
  { name: 'AppIcon-20x20@3x.png', size: 60 },
  { name: 'AppIcon-29x29@2x.png', size: 58 },
  { name: 'AppIcon-29x29@3x.png', size: 87 },
  { name: 'AppIcon-40x40@2x.png', size: 80 },
  { name: 'AppIcon-40x40@3x.png', size: 120 },
  { name: 'AppIcon-60x60@2x.png', size: 120 },
  { name: 'AppIcon-60x60@3x.png', size: 180 },
  { name: 'AppIcon-1024x1024.png', size: 1024 }
];

async function generateIcons() {
  try {
    console.log('🚀 Generando íconos de la app desde logo_app.png...');
    
    // Verificar que existe el logo base
    if (!fs.existsSync(logoPath)) {
      console.error('❌ No se encontró logo_app.png en:', logoPath);
      return;
    }

    // Generar íconos para Android
    console.log('📱 Generando íconos para Android...');
    for (const icon of androidIcons) {
      const androidPath = path.join(__dirname, `../android/app/src/main/res/${icon.folder}`);
      
      // Crear directorio si no existe
      if (!fs.existsSync(androidPath)) {
        fs.mkdirSync(androidPath, { recursive: true });
      }

      // Generar ícono normal
      await sharp(logoPath)
        .resize(icon.size, icon.size, { fit: 'cover' })
        .png()
        .toFile(path.join(androidPath, 'ic_launcher.png'));

      // Generar ícono redondeado (mismo imagen por ahora)
      await sharp(logoPath)
        .resize(icon.size, icon.size, { fit: 'cover' })
        .png()
        .toFile(path.join(androidPath, 'ic_launcher_round.png'));

      console.log(`✅ Generado ${icon.folder} (${icon.size}x${icon.size})`);
    }

    // Generar íconos para iOS
    console.log('🍎 Generando íconos para iOS...');
    const iosPath = path.join(__dirname, '../ios/CooperativaAgrariaAppCLI/Images.xcassets/AppIcon.appiconset');
    
    // Crear directorio si no existe
    if (!fs.existsSync(iosPath)) {
      fs.mkdirSync(iosPath, { recursive: true });
    }

    for (const icon of iosIcons) {
      await sharp(logoPath)
        .resize(icon.size, icon.size, { fit: 'cover' })
        .png()
        .toFile(path.join(iosPath, icon.name));

      console.log(`✅ Generado ${icon.name} (${icon.size}x${icon.size})`);
    }

    // Actualizar Contents.json para iOS
    const contentsJson = {
      images: [
        {
          filename: 'AppIcon-20x20@2x.png',
          idiom: 'iphone',
          scale: '2x',
          size: '20x20'
        },
        {
          filename: 'AppIcon-20x20@3x.png',
          idiom: 'iphone',
          scale: '3x',
          size: '20x20'
        },
        {
          filename: 'AppIcon-29x29@2x.png',
          idiom: 'iphone',
          scale: '2x',
          size: '29x29'
        },
        {
          filename: 'AppIcon-29x29@3x.png',
          idiom: 'iphone',
          scale: '3x',
          size: '29x29'
        },
        {
          filename: 'AppIcon-40x40@2x.png',
          idiom: 'iphone',
          scale: '2x',
          size: '40x40'
        },
        {
          filename: 'AppIcon-40x40@3x.png',
          idiom: 'iphone',
          scale: '3x',
          size: '40x40'
        },
        {
          filename: 'AppIcon-60x60@2x.png',
          idiom: 'iphone',
          scale: '2x',
          size: '60x60'
        },
        {
          filename: 'AppIcon-60x60@3x.png',
          idiom: 'iphone',
          scale: '3x',
          size: '60x60'
        },
        {
          filename: 'AppIcon-1024x1024.png',
          idiom: 'ios-marketing',
          scale: '1x',
          size: '1024x1024'
        }
      ],
      info: {
        author: 'xcode',
        version: 1
      }
    };

    fs.writeFileSync(
      path.join(iosPath, 'Contents.json'), 
      JSON.stringify(contentsJson, null, 2)
    );

    console.log('✅ Actualizado Contents.json para iOS');
    console.log('');
    console.log('🎉 ¡Íconos generados exitosamente!');
    console.log('');
    console.log('📝 Próximos pasos:');
    console.log('1. Limpia y recompila la app: npm run android / npm run ios');
    console.log('2. Si no funciona, desinstala la app del dispositivo y vuelve a instalar');
    console.log('3. En algunos casos necesitas limpiar el caché: npx react-native start --reset-cache');
    
  } catch (error) {
    console.error('❌ Error generando íconos:', error);
  }
}

module.exports = { generateIcons };

// Ejecutar si se llama directamente
if (require.main === module) {
  generateIcons();
} 