package io.github.davidverduin.gymtracker

import android.os.Bundle
import com.getcapacitor.BridgeActivity

class MainActivity : BridgeActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        registerPlugin(TimerPlugin::class.java)
        super.onCreate(savedInstanceState)
    }
}
