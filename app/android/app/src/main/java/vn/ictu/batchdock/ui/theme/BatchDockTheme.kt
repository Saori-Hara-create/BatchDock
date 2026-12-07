package vn.ictu.batchdock.ui.theme

import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.Color

// Mint Green Design System synced with app/docs/mockups/README.md (PI 2.3)
val MintPrimary = Color(0xFF0F766E)
val MintPrimaryDark = Color(0xFF115E59)
val MintAccent = Color(0xFF2DD4BF)
val MintSoft = Color(0xFFCCFBF1)
val MintCanvas = Color(0xFFF0FAF7)
val MintForest = Color(0xFF062F28)
val MintTextPrimary = Color(0xFF0B2520)
val MintTextSecondary = Color(0xFF3B5B54)
val MintBorder = Color(0xFFCDEAE0)

private val BatchDockLightColors = lightColorScheme(
    primary = MintPrimary,
    onPrimary = Color.White,
    primaryContainer = MintSoft,
    onPrimaryContainer = MintPrimaryDark,
    secondary = MintAccent,
    onSecondary = MintForest,
    background = MintCanvas,
    onBackground = MintTextPrimary,
    surface = Color.White,
    onSurface = MintTextPrimary,
    outline = MintBorder,
)

@Composable
fun BatchDockTheme(content: @Composable () -> Unit) {
    MaterialTheme(
        colorScheme = BatchDockLightColors,
        content = content,
    )
}
